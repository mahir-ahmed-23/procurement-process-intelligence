#!/usr/bin/env node
/** Native PostgreSQL integration tests, isolated from historical tables/exports. */
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records, csvRows } from '../lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const env = { ...process.env, PGDATABASE: process.env.PGDATABASE || 'procurement_portfolio' };
const scratch = await mkdtemp(join(tmpdir(),'ppi-postgresql-tests-'));
const fixtureRoot = join(scratch,'Fixture Project With Spaces');
const output = join(fixtureRoot,'data/processed');
const report = resolve(root,'evidence/sql/integration-tests.json');
const failures = [];
let assertions = 0;
const check = (condition,message) => { assertions++; if (!condition) failures.push(message); };
function command(binary,args,stdin='') {
  return new Promise((resolvePromise,reject)=>{
    const child=spawn(binary,args,{env,cwd:root,stdio:['pipe','pipe','pipe']});
    let stdout='',stderr='';
    child.stdout.on('data',bytes=>{stdout+=bytes;}); child.stderr.on('data',bytes=>{stderr+=bytes;});
    child.on('error',reject); child.on('close',code=>resolvePromise({code,stdout,stderr}));
    child.stdin.on('error',()=>{}); child.stdin.end(stdin);
  });
}
const sql = statement => command(env.PSQL_BIN || 'psql',['-X','--no-password','-qAt','--set','ON_ERROR_STOP=1'],statement);
const pipeline = (...extra) => command(process.execPath,['scripts/run-pipeline.mjs','--fixture','--replace','--output',output,...extra]);
const serialize = rows => rows.map(row=>row.map(value=>`"${value.replaceAll('"','""')}"`).join(',')).join('\r\n')+'\r\n';
let completed = false;
try {
  const initial = await pipeline('--report',join(scratch,'initial.json'));
  if(initial.code !== 0)throw new Error(initial.stderr);
  const expectation=JSON.parse(await readFile(join(root,'tests/fixtures/expected.json'),'utf8'));
  const actualCases=new Map();
  for await(const row of records(join(output,'case_metrics.csv'))) {
    const expected=expectation.expected[row.case_id];
    check(Boolean(expected),`Unexpected fixture case: ${row.case_id}`);
    check(!actualCases.has(row.case_id),`Duplicate fixture case: ${row.case_id}`);
    actualCases.set(row.case_id,row);
    for(const [field,value] of Object.entries(expected || {}))check(typeof value==='number'?Number(row[field])===value:row[field]===value,`${row.case_id}.${field} differs`);
    check(row.spend_area==='Synthetic, "quoted" area','Quoted source label must survive COPY and export');
    if(!Number(row.eligible))for(const field of ['po_to_receipt_days','receipt_to_invoice_days','invoice_to_clear_days','total_cycle_days'])check(row[field]==='',`${row.case_id}.${field} should be empty`);
  }
  check(actualCases.size===17,'Expected 17 fixture cases');
  const stageFields=new Map([['PO to goods receipt','po_to_receipt_days'],['Goods receipt to invoice','receipt_to_invoice_days'],['Invoice to clearance','invoice_to_clear_days']]);
  let stageRows=0;const stageKeys=new Set();
  for await(const row of records(join(output,'stage_metrics.csv'))) {
    const expected=expectation.expected[row.case_id],key=JSON.stringify([row.case_id,row.stage]);
    check(expected?.eligible===1,'Only eligible cases may have stages');
    check(stageFields.has(row.stage),'Unknown stage');
    check(!stageKeys.has(key),'Duplicate stage');stageKeys.add(key);
    check(Number(row.stage_days)===expected?.[stageFields.get(row.stage)],'Incorrect fixture stage duration');stageRows++;
  }
  check(stageRows===9,'Expected 9 stage rows');
  const originals=new Map();
  for await(const row of records(join(root,'tests/fixtures/synthetic-events.csv'),'windows-1252'))originals.set(row.eventID,row);
  let events=0;
  for await(const row of records(join(output,'event_detail.csv'))) {
    const original=originals.get(row.event_id);
    check(Boolean(original),'Unexpected/duplicate fixture event');
    check(row.case_id===original?.['case concept:name'],'Wrong event parent item');
    check(row.activity===original?.['event concept:name'],'Activity changed');
    check(row.raw_timestamp===original?.['event time:timestamp'],'Raw timestamp changed');
    if(Number(row.invalid_timestamp))check(row.event_timestamp==='','Invalid timestamp was repaired');
    originals.delete(row.event_id);events++;
  }
  check(events===73 && originals.size===0,'Expected all 73 source events exactly once');
  const contracts=await sql(await readFile(join(root,'tests/sql/contracts.sql'),'utf8'));
  check(contracts.code===0,`SQL boundary contracts failed: ${contracts.stderr}`);
  const qualified=await sql("SET search_path = public, pg_catalog; SELECT eligible_cases FROM ppi_fixture.scenario_summary(NULL, 'Goods receipt to invoice', 0);");
  check(qualified.code===0 && qualified.stdout.trim()==='3','Schema-qualified function must bind to its own schema from a normal caller session');
  for(const expression of ["NULL, 'Goods receipt to invoice', -0.1","NULL, 'Goods receipt to invoice', 0.51","NULL, 'Goods receipt to invoice', 'NaN'::float8","NULL, 'Goods receipt to invoice', 'Infinity'::float8","NULL, 'Unknown stage', 0.1","NULL, 'Goods receipt to invoice', NULL"]) {
    const result=await sql(`SELECT * FROM ppi_fixture.scenario_summary(${expression});`);
    check(result.code!==0 && result.stderr.includes('Select a valid stage'),'Invalid scenario input was accepted');
  }
  const rows=[];for await(const row of csvRows([await readFile(join(root,'tests/fixtures/synthetic-events.csv'),'latin1')]))rows.push(row);
  const duplicate=join(scratch,'duplicate.csv');await writeFile(duplicate,serialize([...rows,rows[1]]),'latin1');
  const conflict=join(scratch,'conflict.csv');const changed=rows.map(row=>[...row]);changed[2][2]='CONFLICTING-COMPANY';await writeFile(conflict,serialize(changed),'latin1');
  for(const [name,input,expectedError] of [['duplicate',duplicate,'unique constraint'],['conflict',conflict,'Conflicting case attributes']]) {
    const failureReport=join(scratch,`${name}-failure.json`);
    const failed=await pipeline('--input',input,'--report',failureReport);
    check(failed.code!==0 && failed.stderr.includes(expectedError),`${name} source was not rejected`);
    const state=await sql('SELECT count(*) FROM ppi_fixture.case_metrics;');
    check(state.code===0 && state.stdout.trim()==='17',`${name} failure changed the previous schema`);
    const failure=JSON.parse(await readFile(failureReport,'utf8'));
    check(failure.status==='failed' && failure.databaseCommitted===false,`${name} left stale success evidence`);
  }
  const protection=await command(process.execPath,['scripts/run-pipeline.mjs','--fixture','--replace','--output',join(root,'data/processed'),'--report',join(scratch,'protection.json')]);
  check(protection.code!==0 && protection.stderr.includes('Synthetic fixtures cannot'),'Fixture export could overwrite historical CSVs');
  const empty=join(scratch,'empty.csv');await writeFile(empty,'');
  const emptyRejected=await pipeline('--input',empty,'--report',join(scratch,'empty-failure.json'));
  check(emptyRejected.code!==0 && emptyRejected.stderr.includes('CSV is empty'),'An empty source without a header was accepted');
  const markerChange=await sql("UPDATE ppi_fixture._project_metadata SET project_id = 'foreign-project';");
  if(markerChange.code!==0)throw new Error(markerChange.stderr);
  try {
    const refused=await pipeline('--report',join(scratch,'ownership.json'));
    check(refused.code!==0 && refused.stderr.includes('ownership marker does not match'),'Unowned schema was replaced');
    const marker=await sql('SELECT project_id FROM ppi_fixture._project_metadata;');
    check(marker.stdout.trim()==='foreign-project','Ownership guard changed foreign marker');
  } finally { await sql("UPDATE ppi_fixture._project_metadata SET project_id = 'procurement-process-intelligence:postgresql:v1';"); }
  const externalView = `ppi_review_dependency_${process.pid}`;
  const createDependent=await sql(`CREATE VIEW public.${externalView} AS SELECT case_id FROM ppi_fixture.case_metrics;`);
  if(createDependent.code!==0)throw new Error(createDependent.stderr);
  try {
    const refused=await pipeline('--report',join(scratch,'dependency.json'));
    check(refused.code!==0 && refused.stderr.includes('outside the project schema'),'Cross-schema dependent view was not protected from CASCADE');
    const survives=await sql(`SELECT count(*) FROM public.${externalView};`);
    check(survives.code===0 && survives.stdout.trim()==='17','Dependency guard changed the external view');
  } finally { await sql(`DROP VIEW public.${externalView};`); }
  // Rebuild after negative cases, so the retained native fixture evidence is a
  // current success, while this report records every intentional rejection.
  const final=await pipeline('--report',join(root,'evidence/sql/fixture-execution.json'));
  check(final.code===0,`Final fixture rebuild failed: ${final.stderr}`);
  completed=true;
} catch(error) { failures.push(error.message); }
const result={check:'Native PostgreSQL integration tests',status:completed && !failures.length?'passed':'failed',
  synthetic:true,assertions,cases:17,events:73,stageRows:9,failureCount:failures.length,failures,
  coverage:['all existing 17 synthetic cases','quoted CSV round trip','paths containing spaces','strict calendar parsing','millisecond precision','leap date','invalid timestamp tie handling','no-match scenario','per-case scenario median','zero scenario','schema-qualified scenario call from public search path','invalid scenario arguments','duplicate event rejection','conflicting case attribute rejection','empty source rejection','transactional rollback','failed-run evidence','fixture destination protection','schema ownership protection','cross-schema dependency protection'],
  limitations:'This command exercises PostgreSQL on its current host. It does not establish that CI ran on other operating systems.'};
await mkdir(dirname(report),{recursive:true});await writeFile(report,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));await rm(scratch,{recursive:true,force:true});
if(result.status!=='passed')process.exitCode=1;
