/**
 * Build Tableau Public's item lookup from the two verified PostgreSQL exports.
 * Run npm run data:prepare first, then node tableau/scripts/prepare-public-history.mjs [output.csv].
 * Only the first event carries summary text. Use MAX per selected item for each text field.
 * Keep every row in the event table, including events with matching timestamps.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { records } from '../../tests/lib/csv.mjs';
import { publicOutput } from './public-output.mjs';

const tableau = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(tableau, '../data/processed');
const output = await publicOutput(source, process.argv[2] ?? path.join(tableau, 'Data/item_history.csv'));
const controls = JSON.parse(await readFile(path.join(source, 'run-summary.json'), 'utf8'));
const header = [
  'case_id', 'recorded_time', 'event_key', 'activity', 'case_summary', 'milestones',
  'intervals', 'po_to_receipt', 'receipt_to_invoice', 'invoice_to_clear', 'first_event',
];

async function* checkedRecords(name) {
  const file = path.join(source, name);
  const digest = createHash('sha256').update(await readFile(file)).digest('hex');
  assert.equal(digest, controls.files.find(row => row.name === name)?.sha256, name);
  yield* records(file);
}

function csvLine(values) {
  return values.map(value => /[",\n\r]/.test(value)
    ? '"' + value.replaceAll('"', '""') + '"'
    : value).join(',') + '\n';
}

// Keep the source clock time. No timezone conversion or rounding of nonzero fractions.
function timestamp(value) {
  return value.replace('T', ' ').replace(/\.000$/, '');
}

function milestone(item, name, label) {
  const count = Number(item[name + '_count']);
  if (!count) return label + '   Missing (0)';
  if (count > 1) return label + '   ' + count + ' records';
  const time = item[name + '_timestamp'];
  return label + '   ' + (time ? timestamp(time) : 'Invalid time') + ' (1)';
}

function card(lines) {
  assert(lines.length <= 7 && lines.every(line => line.length <= 55), 'Card exceeds label bounds');
  return lines.join('\n');
}

function summary(item) {
  const eligible = item.eligible === '1';
  const days = [item.po_to_receipt_days, item.receipt_to_invoice_days, item.invoice_to_clear_days];
  if (eligible) {
    assert(days.every(value => value !== '' && Number(value) >= 0));
    assert(Math.abs(days.reduce((sum, value) => sum + Number(value), 0) - Number(item.total_cycle_days)) < 1e-9);
  } else {
    assert(days.every(value => value === '') && item.total_cycle_days === '');
  }
  const details = card([
    'Item   ' + item.case_id + '    |    Events   ' + item.event_count,
    'Spend area   ' + item.spend_area,
    'Vendor   ' + item.vendor,
    'Status   ' + item.cohort_status,
    'Changes   ' + item.change_event_count + '    |    Reversals   ' + item.reversal_event_count,
    'Other financial events   ' + item.other_financial_event_count,
    'Invalid times   ' + item.invalid_timestamp_count + '    |    Outside window   ' + item.outside_window_count,
  ]);
  const times = card([
    milestone(item, 'create', 'PO creation'),
    milestone(item, 'goods_receipt', 'Goods receipt'),
    milestone(item, 'invoice_receipt', 'Invoice receipt'),
    milestone(item, 'clear', 'Invoice clearance'),
    'Milestone ties   ' + (item.missing_milestone === '1' || item.repeated_milestone === '1'
      ? 'Unassessed' : item.tied_milestones === '1' ? 'Yes' : 'No'),
    'Recorded cycle   ' + (eligible ? Number(item.total_cycle_days).toFixed(2) + ' calendar days' : 'Excluded'),
  ]);
  const intervals = eligible
    ? ['PO to receipt', 'Receipt to invoice', 'Invoice to clearance']
      .map((label, index) => label + '   ' + Number(days[index]).toFixed(2) + ' days').join('    |    ')
    : 'Intervals unavailable   |   ' + item.cohort_status;
  return [details, times, intervals, ...days];
}

const items = new Map();
for await (const item of checkedRecords('case_metrics.csv')) {
  assert(!items.has(item.case_id), 'Duplicate item ' + item.case_id);
  items.set(item.case_id, { item, events: [] });
}
assert.equal(items.size, controls.scopedCases);

const eventIds = new Set();
for await (const row of checkedRecords('event_detail.csv')) {
  const group = items.get(row.case_id);
  assert(group, 'Unknown item ' + row.case_id);
  assert(row.event_id && !eventIds.has(row.event_id), 'Missing or duplicate event ID');
  eventIds.add(row.event_id);
  const time = row.event_timestamp ? timestamp(row.event_timestamp) + ' ·' : 'Unknown time';
  const activity = row.activity
    + (row.outside_analysis_window === '1' ? ' | OUTSIDE ANALYSIS WINDOW' : '')
    + (row.invalid_timestamp === '1' ? ' | INVALID TIMESTAMP ' + row.raw_timestamp : '');
  // Text prefixes preserve the exact identifier in Tableau, including long identifiers.
  group.events.push([time, 'E' + row.event_id, activity]);
}
assert.equal(eventIds.size, controls.scopedEvents);

// Equal timestamps stay tied. Event keys provide a deterministic display order only.
function compare(a, b) {
  return a === b ? 0 : a < b ? -1 : 1;
}

function* history() {
  yield csvLine(header);
  const blank = Array(6).fill('');
  for (const { item, events } of items.values()) {
    assert.equal(events.length, Number(item.event_count), item.case_id);
    events.sort((a, b) => compare(a[0], b[0]) || compare(a[1], b[1]));
    const fields = summary(item);
    for (const [index, event] of events.entries()) {
      yield csvLine([item.case_id, ...event, ...(index === 0 ? fields : blank), index === 0 ? '1' : '0']);
    }
  }
}

await pipeline(history(), createWriteStream(output));
console.log(JSON.stringify({ items: items.size, events: eventIds.size, bytes: (await stat(output)).size }));
