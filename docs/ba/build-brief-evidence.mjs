/** Summarise the versioned case outputs for the management brief.
 * This does not replace the PostgreSQL transformation or independent source checks.
 * Run from any working directory: node docs/ba/build-brief-evidence.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from '../../tests/lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const input = resolve(root, 'data/processed/case_metrics.csv');
const rows = [];
for await (const row of records(input)) rows.push(row);
const eligible = rows.filter(row => row.eligible === '1');
const measures = ['po_to_receipt_days', 'receipt_to_invoice_days', 'invoice_to_clear_days', 'total_cycle_days'];
function quantile(sorted, p) {
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * p, lower = Math.floor(index), fraction = index - lower;
  return sorted[lower] + fraction * (sorted[Math.min(lower + 1, sorted.length - 1)] - sorted[lower]);
}
function statistics(group, measure) {
  const values = group.map(row => Number(row[measure])).sort((a, b) => a - b);
  if (group.some(row => row[measure] === '' || !Number.isFinite(Number(row[measure])))) throw new Error(`Missing or invalid eligible duration: ${measure}`);
  return { n: values.length, median: quantile(values, 0.5), p90: quantile(values, 0.9), mean: values.reduce((a, b) => a + b, 0) / values.length, max: values.at(-1) ?? null };
}
const statuses = {};
for (const row of rows) statuses[row.cohort_status] = (statuses[row.cohort_status] || 0) + 1;
const groups = new Map(), scopedGroups = new Map();
for (const row of rows) {
  const label = row.spend_area || '(Missing spend area)';
  if (!scopedGroups.has(label)) scopedGroups.set(label, []);
  scopedGroups.get(label).push(row);
}
for (const row of eligible) {
  const label = row.spend_area || '(Missing spend area)';
  if (!groups.has(label)) groups.set(label, []);
  groups.get(label).push(row);
}
const segments = Array.from(groups, ([spend_area, group]) => ({ spend_area, n: group.length, scoped_n: scopedGroups.get(spend_area).length, eligible_share_of_segment: group.length / scopedGroups.get(spend_area).length, eligible_companies: new Set(group.map(row => row.company)).size, eligible_vendors: new Set(group.map(row => row.vendor)).size, ...Object.fromEntries(measures.map(measure => [measure, statistics(group, measure)])) }));
segments.sort((a, b) => b.receipt_to_invoice_days.median - a.receipt_to_invoice_days.median || b.n - a.n || a.spend_area.localeCompare(b.spend_area));
const sourceProfile = JSON.parse(readFileSync(resolve(root, 'data/provenance/source_profile.json'), 'utf8'));
const result = {
  input: 'data/processed/case_metrics.csv',
  input_sha256: createHash('sha256').update(readFileSync(input)).digest('hex'),
  calculation: 'Summary of case-level outputs; median and p90 use linear interpolation at (n-1)*p. No source transformation occurs in this script. Consult release validation for execution provenance.',
  source_cases: sourceProfile.cases,
  scoped_cases: rows.length,
  eligible_cases: eligible.length,
  excluded_cases: rows.length - eligible.length,
  eligible_share_of_scope: eligible.length / rows.length,
  eligible_share_of_source: eligible.length / sourceProfile.cases,
  primary_reasons: statuses,
  overlapping_flags: Object.fromEntries(['missing_milestone', 'repeated_milestone', 'change_or_reversal', 'other_financial_event', 'out_of_order_milestones', 'tied_milestones'].map(flag => [flag, rows.filter(row => row[flag] === '1').length])),
  overall_eligible: Object.fromEntries(measures.map(measure => [measure, statistics(eligible, measure)])),
  minimum_cases_for_candidate_comparison: 30,
  spend_area_segments: segments,
};
mkdirSync(resolve(root, 'evidence'), { recursive: true });
writeFileSync(resolve(root, 'evidence/management-brief.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ scoped_cases: result.scoped_cases, eligible_cases: result.eligible_cases, eligible_share: result.eligible_share_of_scope, primary_reasons: statuses, overall_eligible: result.overall_eligible, candidate_segments: segments.filter(segment => segment.n >= 30) }, null, 2));
