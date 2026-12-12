/**
 * Build the Tableau Public comparison table from the checked PostgreSQL output.
 * Grain: scope × spend area × scenario interval × reduction. Choose one scope,
 * interval and reduction. Scope-level figures repeat across the visible areas,
 * so display a single value (MIN, AVG or ATTR), never a sum of those figures.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from '../../tests/lib/csv.mjs';
import { publicOutput } from './public-output.mjs';

const tableau = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(tableau, '../data/processed');
const output = await publicOutput(source, process.argv[2] ?? path.join(tableau, 'Data/purchasing_summary.csv'));
const run = JSON.parse(await readFile(path.join(source, 'run-summary.json'), 'utf8'));
const all = 'All spend areas';
const intervals = new Map([
  ['Goods receipt to invoice', 'receipt_to_invoice'],
  ['Invoice to clearance', 'invoice_to_clear'],
  ['PO to goods receipt', 'po_to_receipt'],
]);
const reasons = new Map([
  ['Eligible', 'scope_cohort_eligible'],
  ['Missing milestone', 'scope_missing_milestone'],
  ['Repeated milestone', 'scope_repeated_milestone'],
  ['Change or reversal', 'scope_change_or_reversal'],
  ['Outside analysis window', 'scope_outside_window'],
]);

async function* checkedRecords(name) {
  const file = path.join(source, name);
  const digest = createHash('sha256').update(await readFile(file)).digest('hex');
  assert.equal(digest, run.files.find(row => row.name === name)?.sha256, name);
  yield* records(file);
}

function median(values) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

function summarize(cases) {
  const counts = Object.fromEntries([...reasons.values()].map(key => [key, 0]));
  for (const item of cases) counts[reasons.get(item.cohort_status)]++;
  const eligible = cases.filter(item => item.eligible === '1');
  const typical = field => median(eligible.map(item => item[field]));
  const metrics = {
    items: cases.length,
    eligible_items: eligible.length,
    coverage_pct: 100 * eligible.length / cases.length,
    median_cycle: typical('total_cycle'),
    po_to_receipt: typical('po_to_receipt'),
    receipt_to_invoice: typical('receipt_to_invoice'),
    invoice_to_clear: typical('invoice_to_clear'),
  };
  return { counts, eligible, metrics };
}

function simulate(group, field, rate) {
  const { eligible, metrics } = group;
  const reductions = eligible.map(item => item[field] * rate);
  const cycles = eligible.map((item, index) => item.total_cycle - reductions[index]);
  assert(cycles.every(days => Number.isFinite(days) && days >= 0));
  const scenario_median = median(cycles);
  if (rate === 0) assert.equal(scenario_median, metrics.median_cycle);
  const mean_reduction = eligible.length
    ? reductions.reduce((sum, days) => sum + days, 0) / eligible.length
    : null;
  return { ...metrics, scenario_median, mean_reduction };
}

const count = n => n.toLocaleString('en-US');
const days = n => n === null ? 'N/A' : n.toFixed(2);
const join = (...parts) => parts.join('    |    ');
function labels(m, counts) {
  const empty = 'No eligible items in this spend area';
  return {
    scope_summary: join(
      `${count(m.items)} ${m.items === 1 ? 'item' : 'items'}`,
      `${count(m.eligible_items)} eligible`,
      `${days(m.coverage_pct)}% coverage`,
      m.eligible_items ? `${days(m.median_cycle)} median days` : 'No eligible items',
    ),
    cohort_summary: [
      `Excluded   |   ${count(counts.scope_missing_milestone)} missing`,
      `${count(counts.scope_repeated_milestone)} repeated`,
      `${count(counts.scope_change_or_reversal)} change or reversal`,
      `${count(counts.scope_outside_window)} outside window`,
    ].join('   ·   '),
    scenario_summary: !m.eligible_items ? empty : join(
      `${days(m.median_cycle)} baseline days`,
      `${days(m.scenario_median)} scenario days`,
      `${days(m.mean_reduction)} mean days reduced per item`,
    ),
    interval_summary: !m.eligible_items ? empty : join(
      `${days(m.po_to_receipt)} PO to receipt`,
      `${days(m.receipt_to_invoice)} receipt to invoice`,
      `${days(m.invoice_to_clear)} invoice to clearance`,
    ),
  };
}

const items = [];
const ids = new Set();
for await (const row of checkedRecords('case_metrics.csv')) {
  assert(row.case_id && !ids.has(row.case_id), 'Missing or duplicate item ID');
  ids.add(row.case_id);
  assert(row.spend_area && row.spend_area !== all && reasons.has(row.cohort_status));
  assert.equal(row.eligible, row.cohort_status === 'Eligible' ? '1' : '0');
  for (const field of ['total_cycle', ...intervals.values()]) {
    const raw = row[`${field}_days`];
    if (row.eligible === '0') {
      assert.equal(raw, '', row.case_id);
    } else {
      assert(raw.trim() && Number.isFinite(Number(raw)) && Number(raw) >= 0, row.case_id);
      row[field] = Number(raw);
    }
  }
  if (row.eligible === '1') {
    const sum = row.po_to_receipt + row.receipt_to_invoice + row.invoice_to_clear;
    assert(Math.abs(row.total_cycle - sum) < 1e-9, row.case_id);
  }
  items.push(row);
}

const total = summarize(items);
assert.equal(items.length, run.scopedCases);
assert.equal(total.eligible.length, run.eligibleCases);
for await (const row of checkedRecords('cohort_summary.csv')) {
  assert.equal(total.counts[reasons.get(row.cohort_status)], Number(row.cases));
}
const groups = Map.groupBy(items, row => row.spend_area);
const areas = new Map();
for await (const row of checkedRecords('spend_area_summary.csv')) {
  const group = summarize(groups.get(row.spend_area));
  const m = group.metrics;
  assert.equal(m.items, Number(row.scoped_cases));
  assert.equal(m.eligible_items, Number(row.eligible_cases));
  assert(Math.abs(m.coverage_pct - 100 * Number(row.coverage)) < 1e-9);
  for (const field of ['total_cycle', ...intervals.values()]) {
    const sql = row[`median_${field}_days`];
    const actual = field === 'total_cycle' ? m.median_cycle : m[field];
    if (!m.eligible_items) assert.equal(sql, '');
    else assert(sql && Math.abs(actual - Number(sql)) < 1e-9, row.spend_area);
  }
  areas.set(row.spend_area, group);
}
assert.equal(areas.size, groups.size);

const rows = [];
for (const [scenario_interval, field] of intervals) {
  for (let pct = 0; pct <= 50; pct += 5) {
    const reduction = `${String(pct).padStart(2, '0')}% reduction`;
    const overall = simulate(total, field, pct / 100);
    for (const [spend_area, group] of areas) {
      const area = simulate(group, field, pct / 100);
      for (const scope of [all, spend_area]) {
        const m = scope === all ? overall : area;
        const { counts } = scope === all ? total : group;
        rows.push({
          scope, spend_area, scenario_interval, reduction, ...area,
          scope_items: m.items, scope_eligible: m.eligible_items,
          scope_coverage_pct: m.coverage_pct, scope_median_cycle: m.median_cycle,
          scope_po_to_receipt: m.po_to_receipt, scope_receipt_to_invoice: m.receipt_to_invoice,
          scope_invoice_to_clear: m.invoice_to_clear, scope_scenario_median: m.scenario_median,
          scope_mean_reduction: m.mean_reduction,
          ...counts, ...labels(m, counts),
          area_label: `${spend_area}   ·   ${count(area.eligible_items)} of ${count(area.items)}`,
        });
      }
    }
  }
}

const csvField = value => typeof value === 'string'
  ? `"${value.replaceAll('"', '""')}"`
  : value ?? '';
const header = Object.keys(rows[0]);
const lines = rows.map(row => header.map(key => csvField(row[key])).join(','));
await writeFile(output, [header.join(','), ...lines, ''].join('\n'));
console.log(JSON.stringify({ output, rows: rows.length, areas: areas.size, ...total.metrics }));
