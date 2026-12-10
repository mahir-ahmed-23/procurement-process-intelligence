#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from './lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureRoot = process.argv[2] && resolve(process.argv[2]);
const expectation = JSON.parse(readFileSync(resolve(root,'tests/fixtures/expected.json'),'utf8'));
const report = resolve(root,'evidence/fixture-checks.json');
let assertions = 0;
const failures = [];
const check = (value, message) => { assertions += 1; if (!value) failures.push(message); };
const save = result => { mkdirSync(dirname(report),{recursive:true}); writeFileSync(report,`${JSON.stringify(result,null,2)}\n`); };
process.on('uncaughtException', error => {
  save({ check: 'Synthetic pipeline boundary cases', status: 'failed', assertions, error: error.message });
  console.error(error); process.exitCode = 1;
});
if (!fixtureRoot || fixtureRoot === root) throw new Error('Pass the isolated temporary pipeline project root, not the historical project root');
const actual = new Map();
for await (const row of records(resolve(fixtureRoot,'data/processed/case_metrics.csv'))) {
  check(Boolean(expectation.expected[row.case_id]), `Unexpected case ${row.case_id}`);
  check(!actual.has(row.case_id), `Duplicate case ${row.case_id}`);
  actual.set(row.case_id,row);
  for (const [field,value] of Object.entries(expectation.expected[row.case_id] || {})) {
    check(typeof value === 'number' ? Number(row[field]) === value : row[field] === value, `${row.case_id}.${field}: expected ${JSON.stringify(value)}, got ${JSON.stringify(row[field])}`);
  }
  check(row.spend_area === 'Synthetic, "quoted" area', `${row.case_id}: quoted label changed`);
  if (!Number(row.eligible)) {
    for (const field of ['po_to_receipt_days','receipt_to_invoice_days','invoice_to_clear_days','total_cycle_days']) {
      check(row[field] === '', `${row.case_id}: excluded case exposes ${field}`);
    }
  }
}
check(actual.size === expectation.cases, `Expected ${expectation.cases} cases; got ${actual.size}`);

let stageCount = 0;
const stageKeys = new Set();
const stageMap = new Map([['PO to goods receipt','po_to_receipt_days'],['Goods receipt to invoice','receipt_to_invoice_days'],['Invoice to clearance','invoice_to_clear_days']]);
for await (const row of records(resolve(fixtureRoot,'data/processed/stage_metrics.csv'))) {
  const expected = expectation.expected[row.case_id];
  check(expected?.eligible === 1, `${row.case_id}: noneligible stage row`);
  check(stageMap.has(row.stage), `${row.case_id}: unknown stage ${row.stage}`);
  const key = JSON.stringify([row.case_id,row.stage]);
  check(!stageKeys.has(key), `${row.case_id}: duplicate stage`); stageKeys.add(key);
  check(Number(row.stage_days) === expected?.[stageMap.get(row.stage)], `${row.case_id}: wrong ${row.stage} duration`);
  stageCount += 1;
}
const expectedStageRows = Object.values(expectation.expected).filter(item=>item.eligible===1).length*3;
check(stageCount === expectedStageRows, `Expected ${expectedStageRows} stage rows; got ${stageCount}`);

const originalEvents = new Map();
for await (const row of records(resolve(root,'tests/fixtures/synthetic-events.csv'),'windows-1252')) originalEvents.set(row.eventID,row);
const eventCounts = new Map(), invalidCounts = new Map();
let eventCount = 0;
for await (const row of records(resolve(fixtureRoot,'data/processed/event_detail.csv'))) {
  const original = originalEvents.get(row.event_id);
  check(Boolean(original), `${row.event_id}: unexpected or duplicate event`);
  check(row.case_id === original['case concept:name'], `${row.event_id}: wrong parent item`);
  check(row.activity === original['event concept:name'], `${row.event_id}: activity changed`);
  check(row.raw_timestamp === original['event time:timestamp'], `${row.event_id}: original timestamp changed`);
  if (Number(row.invalid_timestamp)) check(row.event_timestamp === '', `${row.event_id}: malformed timestamp was silently repaired`);
  eventCounts.set(row.case_id,(eventCounts.get(row.case_id)||0)+1);
  invalidCounts.set(row.case_id,(invalidCounts.get(row.case_id)||0)+Number(row.invalid_timestamp));
  originalEvents.delete(row.event_id); eventCount += 1;
}
check(eventCount === expectation.events && originalEvents.size===0, 'Synthetic event multiplicity was not preserved');
for (const [id,expected] of Object.entries(expectation.expected)) {
  check(eventCounts.get(id)===expected.event_count, `${id}: wrong event count`);
  check(invalidCounts.get(id)===(expected.invalid_timestamp_count||0), `${id}: wrong invalid event count`);
}
const result = {
  check: 'Synthetic pipeline boundary cases', status: failures.length ? 'failed' : 'passed', synthetic: true,
  cases: actual.size, events: eventCount, eligibleCases: expectedStageRows/3, stageRows: stageCount, assertions,
  coverage: ['distinct items on one order','quoted CSV fields','valid intervals','missing milestone','repeated milestone','change marker','reversal marker','subsequent invoice','debit memo','out-of-order milestones','timestamp ties','invalid date format','impossible calendar date','blank timestamp','outside analysis window','exclusion priority'],
  scope: 'These invented records were processed in an isolated isolated pipeline project. They are not part of the historical outputs or workbook.',
  failureCount: failures.length, failures,
};
save(result); console.log(JSON.stringify(result,null,2));
if (failures.length) process.exitCode = 1;
