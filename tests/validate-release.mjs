#!/usr/bin/env node
// Validate shipped PostgreSQL outputs without downloading the original event log.
// These checks test reconciliations and metric identities independently of PostgreSQL.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from './lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const day = 86_400_000;
let assertions = 0;
process.on('uncaughtException', error => {
  mkdirSync(resolve(root, 'evidence'), { recursive: true });
  writeFileSync(resolve(root, 'evidence/release-data-checks.json'), `${JSON.stringify({
    check: 'Independent validation of shipped PostgreSQL CSV outputs', status: 'failed', assertions,
    error: error.message,
  }, null, 2)}\n`);
  console.error(error);
  process.exitCode = 1;
});
function check(condition, message) { assertions += 1; assert.ok(condition, message); }
function number(value, label, nullable = false) {
  if (value === '' && nullable) return null;
  check(value !== '', `${label}: missing numerical value`);
  const result = Number(value);
  check(Number.isFinite(result), `${label}: not a finite number`);
  return result;
}
function integer(value, label) {
  const result = number(value, label);
  check(Number.isInteger(result) && result >= 0, `${label}: expected a nonnegative integer`);
  return result;
}
function flag(value, label) {
  const result = integer(value, label);
  check(result === 0 || result === 1, `${label}: expected 0 or 1`);
  return result;
}
function close(actual, expected, label) {
  check(Math.abs(actual - expected) <= 0.00001, `${label}: ${actual} differs from ${expected}`);
}

const allCases = new Map(), eligibilityCounts = {};
let totalEvents = 0, eligibleCases = 0, tiedEligibleCases = 0;
const counts = ['create_count', 'goods_receipt_count', 'invoice_receipt_count', 'clear_count'];
const clocks = ['create_ms', 'goods_receipt_ms', 'invoice_receipt_ms', 'clear_ms'];
const timestamps = ['create_timestamp', 'goods_receipt_timestamp', 'invoice_receipt_timestamp', 'clear_timestamp'];
const intervals = ['po_to_receipt_days', 'receipt_to_invoice_days', 'invoice_to_clear_days', 'total_cycle_days'];

for await (const row of records(resolve(root, 'data/processed/case_metrics.csv'))) {
  const id = row.case_id;
  check(Boolean(id) && !allCases.has(id), `${id}: empty or duplicate case identifier`);
  check(row.item_category === '3-way match, invoice after GR', `${id}: wrong process category`);
  check(row.company !== '' && row.vendor !== '' && row.spend_area !== '', `${id}: missing display category`);
  const eventCount = integer(row.event_count, `${id}.event_count`);
  check(eventCount > 0, `${id}: zero events`);
  totalEvents += eventCount;
  const milestoneCounts = counts.map(name => integer(row[name], `${id}.${name}`));
  check(milestoneCounts.reduce((a, b) => a + b, 0) <= eventCount, `${id}: milestones exceed events`);
  const invalid = integer(row.invalid_timestamp_count, `${id}.invalid_timestamp_count`);
  const outside = integer(row.outside_window_count, `${id}.outside_window_count`);
  const changes = integer(row.change_event_count, `${id}.change_event_count`);
  const reversals = integer(row.reversal_event_count, `${id}.reversal_event_count`);
  const financial = integer(row.other_financial_event_count, `${id}.other_financial_event_count`);
  check(Math.max(invalid, outside, changes, reversals, financial) <= eventCount, `${id}: event flag count exceeds events`);
  const eligible = flag(row.eligible, `${id}.eligible`);
  const missing = flag(row.missing_milestone, `${id}.missing_milestone`);
  const repeated = flag(row.repeated_milestone, `${id}.repeated_milestone`);
  const changed = flag(row.change_or_reversal, `${id}.change_or_reversal`);
  const otherFinancial = flag(row.other_financial_event, `${id}.other_financial_event`);
  const disordered = flag(row.out_of_order_milestones, `${id}.out_of_order_milestones`);
  const tied = flag(row.tied_milestones, `${id}.tied_milestones`);
  check(missing === Number(milestoneCounts.some(count => count === 0)), `${id}: missing-milestone flag contradicts counts`);
  check(repeated === Number(milestoneCounts.some(count => count > 1)), `${id}: repeated-milestone flag contradicts counts`);
  check(changed === Number(changes + reversals > 0), `${id}: change/reversal flag contradicts counts`);
  check(otherFinancial === Number(financial > 0), `${id}: financial-event flag contradicts its count`);
  const repeatCount = integer(row.repeat_milestone_event_count, `${id}.repeat_milestone_event_count`);
  check(repeatCount < eventCount, `${id}: repeated-event count must be lower than all-event count`);
  check(repeatCount === milestoneCounts.reduce((sum, count) => sum + Math.max(count - 1, 0), 0), `${id}: extra milestone event count contradicts milestone counts`);
  const times = clocks.map(name => number(row[name], `${id}.${name}`, true));
  for (let index = 0; index < times.length; index += 1) {
    if (milestoneCounts[index] === 0) {
      check(times[index] === null && row[timestamps[index]] === '', `${id}: absent milestone has a timestamp`);
    } else if (milestoneCounts[index] === 1 && invalid === 0) {
      check(times[index] !== null, `${id}: observed milestone lacks a numerical time`);
      const text = row[timestamps[index]];
      check(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?$/.test(text), `${id}: timestamp must be a timezone-unspecified ISO value`);
      check(Date.parse(`${text}Z`) === times[index], `${id}: timestamp text and numerical time disagree`);
    } else if (milestoneCounts[index] > 1) {
      check(row[timestamps[index]] === '', `${id}: repeated milestone must not be displayed as a unique milestone timestamp`);
    }
  }
  const allSingle = milestoneCounts.every(count => count === 1) && times.every(time => time !== null);
  if (allSingle) {
    const outOfOrder = times.some((time, index) => index > 0 && time < times[index - 1]);
    check(disordered === Number(outOfOrder), `${id}: chronology flag contradicts milestone values`);
  } else {
    check(disordered === 0 && tied === 0, `${id}: non-unique milestones cannot establish the simple-cohort chronology or ties`);
  }
  const qualifies = invalid === 0 && outside === 0 && !missing && !repeated && !changed && !otherFinancial && !disordered;
  check(eligible === Number(qualifies), `${id}: eligibility contradicts its exclusion flags`);
  check(Boolean(row.cohort_status), `${id}: missing primary cohort status`);
  const expectedStatus = invalid > 0 ? 'Invalid timestamp'
    : outside > 0 ? 'Outside analysis window'
      : missing ? 'Missing milestone'
        : repeated ? 'Repeated milestone'
          : changed ? 'Change or reversal'
            : otherFinancial ? 'Other financial event'
              : disordered ? 'Out-of-order milestones' : 'Eligible';
  check(row.cohort_status === expectedStatus, `${id}: primary cohort reason violates documented priority`);
  eligibilityCounts[row.cohort_status] = (eligibilityCounts[row.cohort_status] || 0) + 1;
  const durations = intervals.map(name => number(row[name], `${id}.${name}`, true));
  if (eligible) {
    eligibleCases += 1;
    check(allSingle, `${id}: eligible case does not have exactly one timestamp per milestone`);
    for (let index = 0; index < times.length; index += 1) {
      check(times[index] >= Date.UTC(2018, 0, 1) && times[index] < Date.UTC(2020, 0, 1), `${id}: eligible milestone falls outside the project analysis window`);
    }
    check(durations.every(value => value !== null && value >= 0), `${id}: eligible duration missing or negative`);
    close(durations[0], (times[1] - times[0]) / day, `${id}: purchase-to-receipt`);
    close(durations[1], (times[2] - times[1]) / day, `${id}: receipt-to-invoice`);
    close(durations[2], (times[3] - times[2]) / day, `${id}: invoice-to-clearance`);
    close(durations[3], (times[3] - times[0]) / day, `${id}: total cycle`);
    close(durations[0] + durations[1] + durations[2], durations[3], `${id}: component durations sum to cycle duration`);
    check(tied === Number(new Set(times).size < times.length), `${id}: timestamp tie flag contradicts the eligible milestones`);
    tiedEligibleCases += tied;
  } else {
    check(durations.every(value => value === null), `${id}: ineligible case exposes a baseline duration`);
  }
  allCases.set(id, { eligible, row, durations, stages: new Map() });
}
check(allCases.size === 15182, `Selected population: expected 15,182 items; got ${allCases.size}`);
check(totalEvents === 319233, `Selected population: expected 319,233 events; got ${totalEvents}`);
check(eligibleCases > 0 && eligibleCases < allCases.size, 'Duration cohort must be a nonempty strict subset of the population');

const stageNames = new Set();
const stageColumns = new Map([
  ['PO to goods receipt', 0], ['Goods receipt to invoice', 1], ['Invoice to clearance', 2],
]);
let stageRows = 0;
for await (const row of records(resolve(root, 'data/processed/stage_metrics.csv'))) {
  const item = allCases.get(row.case_id);
  check(Boolean(item), `${row.case_id}: stage has no parent case`);
  check(item.eligible === 1, `${row.case_id}: excluded case appears in the stage baseline`);
  check(row.company === item.row.company && row.vendor === item.row.vendor && row.spend_area === item.row.spend_area, `${row.case_id}: stage labels differ from parent case`);
  check(Boolean(row.stage) && !item.stages.has(row.stage), `${row.case_id}: empty or duplicate stage`);
  check(stageColumns.has(row.stage), `${row.case_id}: unexpected stage label ${row.stage}`);
  const duration = number(row.stage_days, `${row.case_id}.${row.stage}`);
  check(duration >= 0, `${row.case_id}: negative stage duration`);
  close(duration, item.durations[stageColumns.get(row.stage)], `${row.case_id}: stage label maps to the correct milestone interval`);
  item.stages.set(row.stage, duration); stageNames.add(row.stage); stageRows += 1;
}
check(stageNames.size === 3, `Expected exactly three stage labels; got ${stageNames.size}`);
check(stageRows === eligibleCases * 3, `Stage rows (${stageRows}) do not equal three per eligible case (${eligibleCases})`);
for (const [id, item] of allCases) {
  check(item.stages.size === (item.eligible ? 3 : 0), `${id}: incorrect number of stage records`);
  if (item.eligible) {
    const actual = [...item.stages.values()].sort((a, b) => a - b);
    const expected = item.durations.slice(0, 3).sort((a, b) => a - b);
    actual.forEach((value, index) => close(value, expected[index], `${id}: stage duration values reconcile to case`));
  }
}

const eventIds = new Set();
const eventColumns = new Set(['case_id', 'event_id', 'activity', 'event_timestamp', 'raw_timestamp', 'invalid_timestamp', 'outside_analysis_window', 'company', 'vendor', 'spend_area']);
const milestoneActivity = new Map([
  ['Create Purchase Order Item', 'create_count'], ['Record Goods Receipt', 'goods_receipt_count'],
  ['Record Invoice Receipt', 'invoice_receipt_count'], ['Clear Invoice', 'clear_count'],
]);
let eventRows = 0, timestampTieEvents = 0;
for await (const row of records(resolve(root, 'data/processed/event_detail.csv'))) {
  check(Object.keys(row).length === eventColumns.size && Object.keys(row).every(name => eventColumns.has(name)), 'Event-detail columns do not match the declared public schema');
  const item = allCases.get(row.case_id);
  check(Boolean(item), `${row.case_id}: event has no parent case`);
  check(/^\d+$/.test(row.event_id) && !eventIds.has(row.event_id), `${row.case_id}: empty, non-text-numeric or duplicate event identifier`);
  check(Boolean(row.activity), `${row.event_id}: missing activity`);
  eventIds.add(row.event_id);
  check(row.company === item.row.company && row.vendor === item.row.vendor && row.spend_area === item.row.spend_area, `${row.event_id}: event labels differ from parent case`);
  const invalid = flag(row.invalid_timestamp, `${row.event_id}.invalid_timestamp`);
  const outside = flag(row.outside_analysis_window, `${row.event_id}.outside_analysis_window`);
  let time = null;
  if (!invalid) {
    check(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/.test(row.event_timestamp), `${row.event_id}: event timestamp must preserve source millisecond precision without a timezone`);
    time = Date.parse(`${row.event_timestamp}Z`);
    check(Number.isFinite(time), `${row.event_id}: invalid ISO event timestamp`);
    check(new Date(time).toISOString() === `${row.event_timestamp}Z`, `${row.event_id}: invalid calendar date`);
    const [, yyyy, mm, dd, hh, mi, ss, ms] = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(row.event_timestamp);
    check(row.raw_timestamp === `${dd}-${mm}-${yyyy} ${hh}:${mi}:${ss}.${ms}`, `${row.event_id}: original and normalised timestamps disagree`);
    check(outside === Number(time < Date.UTC(2018, 0, 1) || time >= Date.UTC(2020, 0, 1)), `${row.event_id}: event analysis-window flag is wrong`);
  } else {
    check(row.event_timestamp === '', `${row.event_id}: invalid original timestamp must not be replaced by a valid-looking timestamp`);
  }
  item.timeline ??= { count: 0, invalid: 0, outside: 0, counts: {}, times: new Set() };
  item.timeline.count += 1;
  item.timeline.invalid += invalid;
  item.timeline.outside += outside;
  if (time !== null) {
    if (item.timeline.times.has(time)) timestampTieEvents += 1;
    item.timeline.times.add(time);
  }
  const milestone = milestoneActivity.get(row.activity);
  if (milestone) item.timeline.counts[milestone] = (item.timeline.counts[milestone] || 0) + 1;
  eventRows += 1;
}
check(eventRows === 319233, `Expected all319,233 scoped events; got ${eventRows}`);
for (const [id, item] of allCases) {
  check(Boolean(item.timeline), `${id}: no event detail`);
  check(item.timeline.count === Number(item.row.event_count), `${id}: event-detail count differs from case count`);
  check(item.timeline.invalid === Number(item.row.invalid_timestamp_count), `${id}: invalid timestamp count differs between event and case tables`);
  check(item.timeline.outside === Number(item.row.outside_window_count), `${id}: analysis-window exception count differs between event and case tables`);
  for (const milestone of milestoneActivity.values()) {
    check((item.timeline.counts[milestone] || 0) === Number(item.row[milestone]), `${id}: event detail does not preserve ${milestone}`);
  }
}

const summary = {
  check: 'Independent validation of shipped PostgreSQL CSV outputs',
  status: 'passed',
  selectedCaseCount: allCases.size,
  selectedEventCount: totalEvents,
  eligibleCaseCount: eligibleCases,
  eligibleCasesWithTiedMilestones: tiedEligibleCases,
  cohortCounts: eligibilityCounts,
  stageRowCount: stageRows,
  stageLabels: [...stageNames].sort(),
  eventDetailRows: eventRows,
  eventDetailTimestampTies: timestampTieEvents,
  assertions,
  scope: 'CSV parsing, grain, coverage, flags, chronology, denominator reconciliation, duration arithmetic and complete event-detail multiplicity. Equal timestamps are counted as ties and are not treated as evidence of event order. This is not a Tableau rendering check or proof of business causation.',
};
mkdirSync(resolve(root, 'evidence'), { recursive: true });
writeFileSync(resolve(root, 'evidence/release-data-checks.json'), `${JSON.stringify(summary, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
