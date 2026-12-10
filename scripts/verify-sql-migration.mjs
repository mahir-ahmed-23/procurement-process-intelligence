#!/usr/bin/env node
/** One-time migration check against the earlier independently validated export.
 * CSV serialization and row order may differ. Compare logical keys and values;
 * identifiers stay strings and floating-point durations must be numerically exact.
 */
import { readFile, realpath, mkdir, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from '../tests/lib/csv.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseline = resolve(process.argv[2] || resolve(root,'data/processed'));
const candidate = resolve(process.argv[3] || resolve(root,'data/sql-output'));
const report = resolve(root,'evidence/sql/migration-comparison.json');
if (await realpath(baseline) === await realpath(candidate)) throw new Error('Baseline and candidate directories must differ, including symlink aliases.');
const numeric = new Set(['event_count','create_count','goods_receipt_count','invoice_receipt_count','clear_count',
  'change_event_count','reversal_event_count','other_financial_event_count','invalid_timestamp_count',
  'outside_window_count','create_ms','goods_receipt_ms','invoice_receipt_ms','clear_ms','eligible',
  'missing_milestone','repeated_milestone','change_or_reversal','other_financial_event',
  'out_of_order_milestones','tied_milestones','repeat_milestone_event_count','po_to_receipt_days',
  'receipt_to_invoice_days','invoice_to_clear_days','invoice_to_clear_days','total_cycle_days',
  'stage_days','invalid_timestamp','outside_analysis_window']);
let comparedValues = 0, differences = 0;
const firstDifferences = [], tables = [];
const digest = async path => { const hash=createHash('sha256'); for await(const bytes of createReadStream(path))hash.update(bytes);return hash.digest('hex'); };
const check = (ok, message) => { comparedValues++; if (!ok) { differences++; if (firstDifferences.length < 20) firstDifferences.push(message); } };
for (const name of ['case_metrics.csv','stage_metrics.csv','event_detail.csv']) {
  const keyOf = row => name === 'event_detail.csv' ? row.event_id : name === 'stage_metrics.csv' ? JSON.stringify([row.case_id,row.stage]) : row.case_id;
  const originals = new Map();
  let originalCount = 0, actualCount = 0;
  for await (const row of records(resolve(baseline,name))) {
    const key = keyOf(row);
    if (originals.has(key)) throw new Error(`Duplicate baseline key in ${name}: ${key}`);
    originals.set(key,row); originalCount++;
  }
  for await (const row of records(resolve(candidate,name))) {
    const key = keyOf(row), original = originals.get(key);
    actualCount++;
    check(Boolean(original), `${name}: unexpected or duplicate key ${key}`);
    if (!original) continue;
    check(JSON.stringify(Object.keys(row)) === JSON.stringify(Object.keys(original)), `${name}: header mismatch`);
    for (const [field,value] of Object.entries(original)) {
      const actual = row[field];
      const same = numeric.has(field) && value !== '' && actual !== ''
        ? Number.isFinite(Number(value)) && Number(value) === Number(actual)
        : value === actual;
      check(same, `${name} ${key}.${field}: baseline=${JSON.stringify(value)}, PostgreSQL=${JSON.stringify(actual)}`);
    }
    originals.delete(key);
  }
  check(originals.size === 0, `${name}: ${originals.size} missing rows`);
  tables.push({name,baselineRows:originalCount,postgresqlRows:actualCount,
    baselineSha256:await digest(resolve(baseline,name)),postgreSQLSha256:await digest(resolve(candidate,name))});
}
const execution = JSON.parse(await readFile(resolve(candidate,'run-summary.json'),'utf8'));
check(execution.status==='passed' && execution.publicationComplete===true,'Candidate lacks a complete passing execution manifest');
for(const table of tables)check(table.postgreSQLSha256===execution.files.find(file=>file.name===table.name)?.sha256,`${table.name}: bytes differ from execution manifest`);
const result = { check:'Independent export migration comparison',status:differences?'failed':'passed',
  baseline:'Previously validated pre-migration CSV snapshot', candidate:'Native PostgreSQL exports',
  sourceSha256:execution.sourceSha256, candidateFiles:execution.files, tables, comparedValues,
  differenceCount:differences, firstDifferences,
  comparison:'All fields compared by logical case/stage/event keys. Numeric values compare exactly as IEEE-754 doubles; empty values remain distinct from zero. CSV quoting and row order are not meaningful differences.' };
await mkdir(dirname(report),{recursive:true}); await writeFile(report,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2)); if(differences)process.exitCode=1;
