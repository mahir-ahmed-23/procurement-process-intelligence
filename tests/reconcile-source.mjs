#!/usr/bin/env node
// Optional independent cross-check against the original 527 MB source.
// The PostgreSQL pipeline produces analytical tables; this independently checks them.
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from './lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'data/raw/BPI_Challenge_2019.csv');
const output = resolve(root, 'evidence/source-reconciliation.json');
const expectedHash = '7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00';
const milestones = new Map([
  ['Create Purchase Order Item', ['create_count', 'create_ms']],
  ['Record Goods Receipt', ['goods_receipt_count', 'goods_receipt_ms']],
  ['Record Invoice Receipt', ['invoice_receipt_count', 'invoice_receipt_ms']],
  ['Clear Invoice', ['clear_count', 'clear_ms']],
]);
const changes = new Set(['Change Quantity', 'Change Price', 'Change Approval for Purchase Order', 'Change Delivery Indicator', 'Change Storage Location', 'Change Currency', 'Change Final Invoice Indicator', 'Change payment term', 'Change Rejection Indicator']);
const reversals = new Set(['Cancel Invoice Receipt', 'Cancel Goods Receipt', 'Cancel Subsequent Invoice', 'Delete Purchase Order Item', 'Reactivate Purchase Order Item']);
const financial = new Set(['Record Subsequent Invoice', 'Vendor creates debit memo']);
const counts = ['event_count', 'create_count', 'goods_receipt_count', 'invoice_receipt_count', 'clear_count', 'change_event_count', 'reversal_event_count', 'other_financial_event_count', 'invalid_timestamp_count', 'outside_window_count'];
const actualCases = new Map(), observed = new Map(), actualEvents = new Map();
const differences = [];
let comparedValues = 0, differenceCount = 0;
function equal(actual, expected, caseId, field) {
  comparedValues += 1;
  if (actual !== expected) {
    differenceCount += 1;
    if (differences.length < 25) differences.push({ case_id: caseId, field, actual, expected });
  }
}
function save(result) {
  mkdirSync(resolve(root, 'evidence'), { recursive: true });
  writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
}
process.on('uncaughtException', error => {
  save({ check: 'Independent original-source reconciliation', status: 'failed', error: error.message });
  console.error(error); process.exitCode = 1;
});

const hash = createHash('sha256');
for await (const bytes of createReadStream(source)) hash.update(bytes);
const actualHash = hash.digest('hex');
if (actualHash !== expectedHash) throw new Error('Original CSV checksum does not match the pinned source');
for await (const row of records(resolve(root, 'data/processed/case_metrics.csv'))) {
  if (actualCases.has(row.case_id)) throw new Error(`Duplicate output case: ${row.case_id}`);
  actualCases.set(row.case_id, row);
}
for await (const row of records(resolve(root, 'data/processed/event_detail.csv'))) {
  if (actualEvents.has(row.event_id)) throw new Error(`Duplicate output event: ${row.event_id}`);
  actualEvents.set(row.event_id, row);
}
const exportedEvents = actualEvents.size;
let selectedOriginalEvents = 0;

for await (const row of records(source, 'windows-1252')) {
  if (row['case Item Category'] !== '3-way match, invoice after GR') continue;
  selectedOriginalEvents += 1;
  const id = row['case concept:name'];
  let item = observed.get(id);
  if (!item) {
    item = {
      ...Object.fromEntries(counts.map(name => [name, 0])),
      company: row['case Company'], vendor: row['case Vendor'], spend_area: row['case Spend area text'],
      times: {},
    };
    observed.set(id, item);
  }
  const activity = row['event concept:name'];
  const match = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(row['event time:timestamp']);
  let time = null;
  if (match) {
    const [, dd, mm, yyyy, hh, mi, ss, ms] = match;
    const iso = `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}.${ms}Z`;
    const candidate = Date.parse(iso);
    if (Number.isFinite(candidate) && new Date(candidate).toISOString() === iso) time = candidate;
  }
  const exported = actualEvents.get(row.eventID);
  if (!exported) equal(false, true, row.eventID, 'event_present_in_output');
  else {
    equal(exported.case_id, id, row.eventID, 'event_case_id');
    equal(exported.activity, activity, row.eventID, 'event_activity');
    equal(exported.raw_timestamp, row['event time:timestamp'], row.eventID, 'raw_timestamp');
    equal(exported.event_timestamp, time === null ? '' : new Date(time).toISOString().slice(0, -1), row.eventID, 'event_timestamp');
    actualEvents.delete(row.eventID);
  }
  item.event_count += 1;
  if (time === null) item.invalid_timestamp_count += 1;
  else if (time < Date.UTC(2018, 0, 1) || time >= Date.UTC(2020, 0, 1)) item.outside_window_count += 1;
  if (changes.has(activity)) item.change_event_count += 1;
  if (reversals.has(activity)) item.reversal_event_count += 1;
  if (financial.has(activity)) item.other_financial_event_count += 1;
  if (milestones.has(activity)) {
    const [countField, timeField] = milestones.get(activity);
    item[countField] += 1;
    if (time !== null) item.times[timeField] = Math.min(item.times[timeField] ?? Infinity, time);
  }
}

equal(actualCases.size, observed.size, 'ALL', 'selected_case_count');
equal(actualEvents.size, 0, 'ALL', 'event_ids_not_in_original_scope');
equal(exportedEvents, selectedOriginalEvents, 'ALL', 'selected_event_count');
for (const [id, expected] of observed) {
  const actual = actualCases.get(id);
  if (!actual) { equal(false, true, id, 'present_in_output'); continue; }
  for (const field of counts) equal(Number(actual[field]), expected[field], id, field);
  for (const field of ['company', 'vendor']) equal(actual[field], expected[field], id, field);
  if (expected.spend_area !== '') equal(actual.spend_area, expected.spend_area, id, 'spend_area');
  const extraMilestones = [...milestones.values()].reduce((sum, [countField]) => sum + Math.max(0, expected[countField] - 1), 0);
  equal(Number(actual.repeat_milestone_event_count), extraMilestones, id, 'repeat_milestone_event_count');
  for (const [countField, timeField] of milestones.values()) {
    if (expected[countField] === 0) equal(actual[timeField], '', id, timeField);
    // Unique-milestone timestamps are unambiguous and directly test the
    // date parser and per-case grouping used for every eligible interval.
    if (expected[countField] === 1) equal(Number(actual[timeField]), expected.times[timeField], id, timeField);
  }
}
const result = {
  check: 'Independent original-source reconciliation', status: differenceCount === 0 ? 'passed' : 'failed',
  sourceSha256: actualHash, sourceEncoding: 'windows-1252',
  originalSelectedCases: observed.size, exportedSelectedCases: actualCases.size,
  originalSelectedEvents: selectedOriginalEvents, exportedEvents,
  comparedValues, differenceCount, firstDifferences: differences,
  scope: 'Every scoped case checked for original event counts, milestone counts, unique-milestone timestamps, label consistency, change/reversal/financial markers, analysis-window flags and extra milestone event counts. Every scoped event independently matched by its original event ID, case, activity and raw/normalised timestamp. This script creates no analytical output tables.',
};
save(result); console.log(JSON.stringify(result, null, 2));
if (differenceCount > 0) process.exitCode = 1;
