#!/usr/bin/env node
/** Run the complete PostgreSQL transformation with the native psql client.
 * No npm packages. Connection details use libpq's PG* variables / password file.
 * Only an explicitly marked project schema may be replaced, in a transaction.
 */
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { basename, dirname, resolve, join, relative, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { csvRows } from '../tests/lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceHash = '7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00';
const projectMarker = 'procurement-process-intelligence:postgresql:v1';
let attempt;
const exportFiles = ['case_metrics.csv', 'stage_metrics.csv', 'event_detail.csv',
  'spend_area_summary.csv', 'cohort_summary.csv', 'monthly_creation_summary.csv'];
const rawColumns = ['event_id','spend_area','company','document_type','sub_spend_area',
  'purchasing_document','document_category','vendor','item_type','item_category',
  'spend_classification','source_system','vendor_name','gr_based_invoice_verification',
  'item','case_id','goods_receipt','event_user','resource','activity','cumulative_net_worth','raw_timestamp'];
const sourceHeader = ['eventID','case Spend area text','case Company','case Document Type',
  'case Sub spend area text','case Purchasing Document','case Purch. Doc. Category name',
  'case Vendor','case Item Type','case Item Category','case Spend classification text',
  'case Source','case Name','case GR-Based Inv. Verif.','case Item','case concept:name',
  'case Goods Receipt','event User','event org:resource','event concept:name',
  'event Cumulative net worth (EUR)','event time:timestamp'];

function options(args) {
  const result = { fixture: false, replace: false };
  for (let i = 0; i < args.length; i++) {
    const name = args[i];
    if (name === '--fixture') result.fixture = true;
    else if (name === '--replace') result.replace = true;
    else if (['--input','--output','--report'].includes(name) && args[i + 1] && !args[i + 1].startsWith('--')) result[name.slice(2)] = resolve(args[++i]);
    else if (name === '--help') result.help = true;
    else throw new Error(`Unknown or incomplete option: ${name}`);
  }
  if (result.input && !result.fixture) throw new Error('--input is only permitted with --fixture; historical runs use the pinned publisher source.');
  return result;
}
function literal(value) {
  if (/[\r\n\0]/.test(value)) throw new Error('Paths containing a newline or NUL are not supported.');
  return `'${value.replaceAll('\\', '/').replaceAll("'", "''")}'`;
}
async function sha256(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
async function validateHeader(path) {
  const stream = createReadStream(path, { encoding: 'latin1' });
  let foundHeader = false;
  try {
    for await (const row of csvRows(stream)) {
      if (JSON.stringify(row.map(x => x.trim())) !== JSON.stringify(sourceHeader)) throw new Error('Source CSV columns do not match the documented publisher schema.');
      foundHeader = true;
      break;
    }
  } finally { stream.destroy(); }
  if (!foundHeader) throw new Error('Source CSV is empty; the documented header is required.');
}
async function canonicalPath(path) {
  try { return await realpath(path); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const parent = dirname(path);
    if (parent === path) throw error;
    return join(await canonicalPath(parent), basename(path));
  }
}
async function protectFixtureDestination(output) {
  const candidate = await canonicalPath(output);
  for (const location of ['data/processed','tableau/Data','excel/data']) {
    const protectedPath = await canonicalPath(resolve(root,location));
    const distance = relative(protectedPath,candidate);
    if (!distance || (!distance.startsWith('..') && !isAbsolute(distance))) {
      throw new Error('Synthetic fixtures cannot be exported into historical data or dashboard directories. Use a separate temporary directory.');
    }
  }
}
function runPsql(script, env) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.env.PSQL_BIN || 'psql', ['-X','--no-password','--quiet','--set','ON_ERROR_STOP=1'],
      { env, stdio: ['pipe','pipe','pipe'] });
    let output = '', errors = '';
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-16000); });
    child.on('error', error => reject(new Error(`Could not run psql (${error.code || 'unknown error'}). Install PostgreSQL and add psql to PATH or set PSQL_BIN.`)));
    child.on('close', code => code === 0 ? resolvePromise(output) : reject(new Error(`PostgreSQL pipeline failed (exit ${code}).\n${errors}`)));
    child.stdin.on('error', () => {}); // The exit event provides the SQL error if psql closes early.
    child.stdin.end(script);
  });
}

async function main() {
  const args = options(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/run-pipeline.mjs [--replace] [--output DIR] [--report FILE]\n       node scripts/run-pipeline.mjs --fixture [--input FILE] [--replace] [--output DIR] [--report FILE]\nConnection: PGHOST, PGPORT, PGUSER, PGDATABASE (default procurement_portfolio), PGPASSFILE.\nDatabase must already exist. --replace only replaces this project\'s marked schema and known output files.');
    return;
  }
  const input = args.input || resolve(root, args.fixture ? 'tests/fixtures/synthetic-events.csv' : 'data/raw/BPI_Challenge_2019.csv');
  const output = args.output || resolve(root, args.fixture ? 'data/sql-fixture' : 'data/sql-output');
  const report = args.report || resolve(root, args.fixture ? 'evidence/sql/fixture-execution.json' : 'evidence/sql/execution.json');
  attempt = { report, phase: 'input validation', synthetic: args.fixture, startedAt: new Date().toISOString(), output };
  if (args.fixture) await protectFixtureDestination(output);
  if (!existsSync(input)) throw new Error('Input CSV is missing. Run npm run data:download for the historical source.');
  const inputHash = await sha256(input);
  if (!args.fixture && inputHash !== sourceHash) throw new Error('Publisher CSV checksum mismatch; no database objects were changed.');
  await validateHeader(input);
  for (const name of [...exportFiles, 'run-summary.json']) {
    if (existsSync(join(output, name)) && !args.replace) throw new Error(`Output already exists: ${name}. Use --replace to replace this project's known outputs.`);
  }
  const schema = args.fixture ? 'ppi_fixture' : 'ppi_analytics';
  const env = { ...process.env, PGDATABASE: process.env.PGDATABASE || 'procurement_portfolio', PGAPPNAME: 'procurement-portfolio-pipeline', PGCLIENTENCODING: 'UTF8' };
  if (['postgres','template0','template1'].includes(env.PGDATABASE)) throw new Error('Use a dedicated project database, not a PostgreSQL maintenance database.');
  const scratch = await mkdtemp(join(tmpdir(), 'ppi-sql-export-'));
  const started = new Date();
  const sqlFiles = ['01_source.sql','02_transform.sql','03_analysis.sql','04_assertions.sql'];
  const scripts = await Promise.all(sqlFiles.map(name => readFile(join(root,'sql',name),'utf8')));
  const implementationFiles = [{ name:'scripts/run-pipeline.mjs',sha256:await sha256(join(root,'scripts/run-pipeline.mjs')) },
    ...sqlFiles.map((name,index)=>({name:`sql/${name}`,sha256:createHash('sha256').update(scripts[index]).digest('hex')}))];
  const prepare = `BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '15min';
SET LOCAL client_min_messages = warning;
SET LOCAL timezone = 'UTC';
SET LOCAL datestyle = 'ISO, YMD';
SET LOCAL extra_float_digits = 3;
SELECT pg_advisory_xact_lock(3185192019);
DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = '${schema}') THEN
    IF ${args.replace ? 'false' : 'true'} THEN
      RAISE EXCEPTION 'Project schema already exists; rerun with --replace to rebuild it';
    END IF;
    IF to_regclass('${schema}._project_metadata') IS NULL THEN
      RAISE EXCEPTION 'Schema exists without this project ownership marker; refusing replacement';
    END IF;
    IF (SELECT count(*) FROM ${schema}._project_metadata WHERE project_id = '${projectMarker}') <> 1
       OR (SELECT count(*) FROM ${schema}._project_metadata) <> 1 THEN
      RAISE EXCEPTION 'Project ownership marker does not match; refusing replacement';
    END IF;
    -- CASCADE must not remove a user's view, foreign key or other object in
    -- another schema. Follow dependency edges before dropping our own model.
    IF EXISTS (
      WITH RECURSIVE dependent(classid,objid,objsubid) AS (
        SELECT classid,objid,objsubid FROM pg_depend
        WHERE refclassid = 'pg_namespace'::regclass
          AND refobjid = (SELECT oid FROM pg_namespace WHERE nspname = '${schema}')
        UNION
        SELECT child.classid,child.objid,child.objsubid FROM pg_depend child
        JOIN dependent parent ON child.refclassid = parent.classid
          AND child.refobjid = parent.objid
          AND (parent.objsubid = 0 OR child.refobjsubid = parent.objsubid)
      )
      SELECT 1 FROM dependent d
      CROSS JOIN LATERAL pg_identify_object(d.classid,d.objid,d.objsubid) identified
      WHERE (identified.schema IS NOT NULL AND identified.schema NOT IN ('${schema}','pg_toast'))
         OR identified.type IN ('cast','transform')
         OR (d.classid = 'pg_rewrite'::regclass AND EXISTS (
             SELECT 1 FROM pg_rewrite r JOIN pg_class c ON c.oid = r.ev_class
             JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE r.oid = d.objid AND n.nspname <> '${schema}'
         ))
         OR (d.classid = 'pg_constraint'::regclass AND EXISTS (
             SELECT 1 FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
             JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE k.oid = d.objid AND n.nspname <> '${schema}'
         ))
    ) THEN
      RAISE EXCEPTION 'Objects outside the project schema depend on it; refusing cascading replacement';
    END IF;
    EXECUTE 'DROP SCHEMA ${schema} CASCADE';
  END IF;
END;
$guard$;
CREATE SCHEMA ${schema};
SET LOCAL search_path = ${schema}, pg_catalog;
CREATE TABLE _project_metadata (project_id text PRIMARY KEY, source_sha256 text NOT NULL, synthetic boolean NOT NULL);
INSERT INTO _project_metadata VALUES ('${projectMarker}', '${inputHash}', ${args.fixture});
`;
  const importCommand = `\n\\copy raw_events (${rawColumns.join(',')}) FROM ${literal(input)} WITH (FORMAT csv, HEADER true, ENCODING 'WIN1252');\n`;
  const totalCheck = args.fixture ? '' : `DO $$ BEGIN
IF (SELECT count(*) FROM raw_events) <> 1595923 OR (SELECT count(DISTINCT case_id) FROM raw_events) <> 251734
   OR (SELECT count(*) FROM scoped_events) <> 319233 OR (SELECT count(*) FROM case_metrics) <> 15182
   OR (SELECT count(*) FROM case_metrics WHERE eligible = 1) <> 5984 THEN
 RAISE EXCEPTION 'Pinned historical population or eligibility count changed';
END IF; END $$;`;
  const queries = {
    'case_metrics.csv': 'SELECT * FROM case_metrics ORDER BY case_id COLLATE "C"',
    'stage_metrics.csv': `SELECT * FROM stage_metrics ORDER BY case_id COLLATE "C", CASE stage WHEN 'PO to goods receipt' THEN 1 WHEN 'Goods receipt to invoice' THEN 2 ELSE 3 END`,
    'event_detail.csv': 'SELECT e.* FROM event_detail e JOIN scoped_events s USING (event_id) ORDER BY s.source_row',
    'spend_area_summary.csv': 'SELECT * FROM spend_area_summary ORDER BY spend_area COLLATE "C"',
    'cohort_summary.csv': 'SELECT * FROM cohort_summary ORDER BY cohort_status COLLATE "C"',
    'monthly_creation_summary.csv': 'SELECT * FROM monthly_creation_summary ORDER BY creation_month COLLATE "C"',
  };
  const exports = Object.entries(queries).map(([name, query]) => `\\copy (${query}) TO ${literal(join(scratch,name))} WITH (FORMAT csv, HEADER true, ENCODING 'UTF8');`).join('\n');
  const summaryQuery = `\\pset tuples_only on
\\pset format unaligned
SELECT 'PPI_SUMMARY:' || json_build_object('postgresqlVersion', version(), 'sourceEvents', (SELECT count(*) FROM raw_events), 'sourceCases', (SELECT count(DISTINCT case_id) FROM raw_events), 'scopedEvents', (SELECT count(*) FROM scoped_events), 'scopedCases', (SELECT count(*) FROM case_metrics), 'eligibleCases', (SELECT count(*) FROM case_metrics WHERE eligible = 1), 'stageRows', (SELECT count(*) FROM stage_metrics))::text;
COMMIT;`;
  try {
    attempt.phase = 'database transaction';
    console.log(`Running PostgreSQL ${args.fixture ? 'synthetic fixture' : 'historical source'} pipeline; schema ${schema}.`);
    const log = await runPsql(prepare + scripts[0] + importCommand + scripts.slice(1).join('\n') + totalCheck + '\n' + exports + '\n' + summaryQuery, env);
    const line = log.split(/\r?\n/).find(x => x.startsWith('PPI_SUMMARY:'));
    if (!line) throw new Error('PostgreSQL committed without the expected run summary. Inspect the project schema before retrying.');
    const summary = JSON.parse(line.slice('PPI_SUMMARY:'.length));
    attempt.phase = 'database committed; publishing CSV exports';
    await mkdir(output, { recursive: true });
    // A complete manifest is the publication gate. Remove it before replacing
    // any CSV so a failed filesystem write cannot leave a false complete run.
    await rm(join(output,'run-summary.json'), { force: true });
    const files = [];
    for (const name of exportFiles) {
      const temporary = join(output, `${name}.tmp`);
      await copyFile(join(scratch,name), temporary);
      await rename(temporary, join(output,name));
      files.push({ name, bytes: (await stat(join(output,name))).size, sha256: await sha256(join(output,name)) });
    }
    const result = { check: 'Native PostgreSQL pipeline execution', status: 'passed', publicationComplete: true, synthetic: args.fixture,
      schema, startedAt: started.toISOString(), completedAt: new Date().toISOString(),
      durationSeconds: (Date.now() - started.valueOf()) / 1000, sourceSha256: inputHash,
      sourceEncoding: 'windows-1252', outputEncoding: 'UTF-8', ...summary, files,
      implementationFiles,
      timestampSemantics: 'Timezone-free recorded calendar values; no claim of UTC, business hours or causal savings.',
      verificationScope: 'Native PostgreSQL execution and SQL contracts. Independent source reconciliation, fixture and export-comparison reports provide separate checks.' };
    await writeFile(join(output,'run-summary.json'), JSON.stringify(result,null,2)+'\n');
    await mkdir(dirname(report), { recursive: true });
    await writeFile(report, JSON.stringify(result,null,2)+'\n');
    attempt.phase = 'complete';
    console.log(JSON.stringify(result,null,2));
  } finally { await rm(scratch, { recursive: true, force: true }); }
}
main().catch(async error => {
  if (attempt) {
    const { report, ...context } = attempt;
    const failed = { check: 'Native PostgreSQL pipeline execution', status: 'failed', ...context,
      completedAt: new Date().toISOString(), publicationComplete: false, error: error.message,
      databaseCommitted: attempt.phase.startsWith('database committed'),
      outputState: attempt.phase.startsWith('database committed')
        ? 'Publication interrupted: do not consume this output directory without a passing, hash-matching run-summary.json.'
        : 'This attempt did not publish CSV outputs. A previous complete output, if any, belongs to its earlier run.' };
    try { await mkdir(dirname(report), { recursive: true }); await writeFile(report, JSON.stringify(failed,null,2)+'\n'); }
    catch { console.error('Could not save the failure report; do not treat an earlier execution report as evidence for this attempt.'); }
  }
  console.error(error.message); process.exitCode = 1;
});
