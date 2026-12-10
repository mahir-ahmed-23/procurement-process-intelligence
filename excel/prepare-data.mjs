import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { records } from '../tests/lib/csv.mjs';

/** Prepare two bounded, lossless extracts for Excel. No random sampling. */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const input = path.join(root, 'data/processed/case_metrics.csv');
const out = path.join(root, 'excel/data');
const rows = [];
for await (const row of records(input)) rows.push(row);
const keys = new Set(rows.map(row => row.case_id));
if (keys.size !== rows.length) throw new Error('Duplicate case IDs in analytical input');
const numeric = value => {
  if (value === '' || !Number.isFinite(Number(value))) throw new Error(`Invalid number: ${value}`);
  return Number(value);
};
const all = rows.map(row => [row.case_id, row.spend_area, numeric(row.eligible), numeric(row.event_count), row.cohort_status]);
const sales = rows.filter(row => row.eligible === '1' && row.spend_area === 'Sales')
  .map(row => [row.case_id, row.company, row.vendor, numeric(row.po_to_receipt_days), numeric(row.receipt_to_invoice_days), numeric(row.invoice_to_clear_days), numeric(row.total_cycle_days)]);
for (const row of sales) if (Math.abs(row[3] + row[4] + row[5] - row[6]) > 1e-9) throw new Error(`Stage reconciliation failed: ${row[0]}`);
const q = p => { const xs = sales.map(row => row[6]).sort((a,b) => a-b); const h=(xs.length-1)*p; return xs[Math.floor(h)]+(xs[Math.ceil(h)]-xs[Math.floor(h)])*(h%1); };
const sum = xs => xs.reduce((a,b) => a+b,0);
const sha256 = createHash('sha256').update(await fs.readFile(input)).digest('hex');
const controls = {
  source: 'data/processed/case_metrics.csv', sha256,
  filters: { case_index: 'All scoped cases; selected five fields only', sales: "eligible = 1 AND spend_area = 'Sales'; all matching cases, sorted by original input order" },
  scopedCases: rows.length, scopedEvents: sum(all.map(row => row[3])), eligibleCases: sum(all.map(row => row[2])),
  salesScopedCases: all.filter(row => row[1] === 'Sales').length, salesEligibleCases: sales.length,
  salesVendors: new Set(sales.map(row => row[2])).size, salesCompanies: new Set(sales.map(row => row[1])).size,
  salesTotalDaysSum: sum(sales.map(row => row[6])), salesMedianDays: q(.5),
  nominalTimeUnits: 'Recorded calendar days. No time zone or working calendar is supplied.',
  sourceTitle: 'BPI Challenge 2019', sourceAuthor: 'Boudewijn van Dongen', license: 'CC BY 4.0',
  sourceDoi: 'https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1'
};
if (controls.scopedCases !== 15182 || controls.salesEligibleCases !== 1551 || controls.eligibleCases !== 5984) throw new Error('Historical baseline changed; review the workbook contract before rebuilding');
const csv = matrix => matrix.map(row => row.map(value => typeof value === 'number' ? value : `"${String(value).replaceAll('"','""')}"`).join(',')).join('\n') + '\n';
const files = new Map([
  ['case_index.csv',csv([['case_id','spend_area','eligible','event_count','cohort_status'],...all])],
  ['sales_eligible.csv',csv([['case_id','company','vendor','po_to_receipt_days','receipt_to_invoice_days','invoice_to_clear_days','total_cycle_days'],...sales])],
  ['controls.json',JSON.stringify(controls,null,2)+'\n']
]);
if (!checkOnly) await fs.mkdir(out, {recursive:true});
for (const [name, contents] of files) {
  if (checkOnly) {
    if (await fs.readFile(path.join(out,name),'utf8') !== contents) throw new Error(`${name} differs from the current analytical source`);
  } else await fs.writeFile(path.join(out,name),contents);
}
console.log(JSON.stringify({mode:checkOnly?'check':'write',scopedCases:controls.scopedCases,salesEligibleCases:sales.length,inputSha256:sha256}));
