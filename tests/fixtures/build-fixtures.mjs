// Synthetic boundary cases only. Never merge these records into historical data.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const headers = JSON.parse(readFileSync(resolve(here, '../../data/provenance/source_profile.json'), 'utf8')).column_names;
const CREATE = 'Create Purchase Order Item', GOODS = 'Record Goods Receipt';
const INVOICE = 'Record Invoice Receipt', CLEAR = 'Clear Invoice';
const date = day => `${String(day).padStart(2, '0')}-01-2018 00:00:00.000`;
const base = () => [[CREATE, date(1)], [GOODS, date(2)], [INVOICE, date(4)], [CLEAR, date(7)]];
const fixtures = [
  { id: 'SYN-SHARED-ORDER_00010', order: 'SYN-SHARED-ORDER', item: '00010', events: base(), expected: { cohort_status: 'Eligible', eligible: 1, po_to_receipt_days: 1, receipt_to_invoice_days: 2, invoice_to_clear_days: 3, total_cycle_days: 6 } },
  { id: 'SYN-SHARED-ORDER_00020', order: 'SYN-SHARED-ORDER', item: '00020', events: [[CREATE,date(1)],[GOODS,date(3)],[INVOICE,date(6)],[CLEAR,date(10)]], expected: { cohort_status: 'Eligible', eligible: 1, po_to_receipt_days: 2, receipt_to_invoice_days: 3, invoice_to_clear_days: 4, total_cycle_days: 9 } },
  { id: 'SYN-MISSING_00010', events: base().slice(0,3), expected: { cohort_status: 'Missing milestone', eligible: 0, clear_count: 0, missing_milestone: 1 } },
  { id: 'SYN-REPEATED_00010', events: [...base(),[GOODS,date(3)]], expected: { cohort_status: 'Repeated milestone', eligible: 0, goods_receipt_count: 2, repeated_milestone: 1, repeat_milestone_event_count: 1 } },
  { id: 'SYN-CHANGE_00010', events: [...base(),['Change Price',date(3)]], expected: { cohort_status: 'Change or reversal', eligible: 0, change_event_count: 1, change_or_reversal: 1 } },
  { id: 'SYN-REVERSAL_00010', events: [...base(),['Cancel Invoice Receipt',date(5)]], expected: { cohort_status: 'Change or reversal', eligible: 0, reversal_event_count: 1, change_or_reversal: 1 } },
  { id: 'SYN-SUBSEQUENT_00010', events: [...base(),['Record Subsequent Invoice',date(5)]], expected: { cohort_status: 'Other financial event', eligible: 0, other_financial_event_count: 1, other_financial_event: 1 } },
  { id: 'SYN-DEBIT_00010', events: [...base(),['Vendor creates debit memo',date(5)]], expected: { cohort_status: 'Other financial event', eligible: 0, other_financial_event_count: 1, other_financial_event: 1 } },
  { id: 'SYN-ORDER_00010', events: [[CREATE,date(1)],[GOODS,date(4)],[INVOICE,date(3)],[CLEAR,date(7)]], expected: { cohort_status: 'Out-of-order milestones', eligible: 0, out_of_order_milestones: 1 } },
  { id: 'SYN-TIE_00010', events: [[CREATE,date(1)],[GOODS,date(3)],[INVOICE,date(3)],[CLEAR,date(7)]], expected: { cohort_status: 'Eligible', eligible: 1, tied_milestones: 1, po_to_receipt_days: 2, receipt_to_invoice_days: 0, invoice_to_clear_days: 4, total_cycle_days: 6 } },
  { id: 'SYN-BAD-FORMAT_00010', events: [[CREATE,date(1)],[GOODS,'2018-01-02'],[INVOICE,date(4)],[CLEAR,date(7)]], expected: { cohort_status: 'Invalid timestamp', eligible: 0, invalid_timestamp_count: 1, missing_milestone: 0 } },
  { id: 'SYN-BAD-CALENDAR_00010', events: [[CREATE,date(1)],[GOODS,'31-02-2018 00:00:00.000'],[INVOICE,date(4)],[CLEAR,date(7)]], expected: { cohort_status: 'Invalid timestamp', eligible: 0, invalid_timestamp_count: 1, missing_milestone: 0 } },
  { id: 'SYN-BLANK_00010', events: [[CREATE,date(1)],[GOODS,''],[INVOICE,date(4)],[CLEAR,date(7)]], expected: { cohort_status: 'Invalid timestamp', eligible: 0, invalid_timestamp_count: 1, missing_milestone: 0 } },
  { id: 'SYN-OUTSIDE_00010', events: [[CREATE,'30-12-2017 00:00:00.000'],...base().slice(1)], expected: { cohort_status: 'Outside analysis window', eligible: 0, outside_window_count: 1 } },
  { id: 'SYN-PRIORITY-INVALID_00010', events: [...base(),[GOODS,'not-a-date'],['Cancel Goods Receipt',date(5)]], expected: { cohort_status: 'Invalid timestamp', eligible: 0, invalid_timestamp_count: 1, repeated_milestone: 1, change_or_reversal: 1 } },
  { id: 'SYN-PRIORITY-WINDOW_00010', events: [[CREATE,'30-12-2017 00:00:00.000'],[GOODS,date(2)],[INVOICE,date(4)]], expected: { cohort_status: 'Outside analysis window', eligible: 0, outside_window_count: 1, missing_milestone: 1 } },
  { id: 'SYN-PRIORITY-MISSING_00010', events: [[CREATE,date(1)],[GOODS,date(2)],[GOODS,date(3)],[CLEAR,date(7)]], expected: { cohort_status: 'Missing milestone', eligible: 0, missing_milestone: 1, repeated_milestone: 1 } },
];

const quote = value => `"${String(value).replaceAll('"','""')}"`;
const rows = [];
let eventId = 900000;
for (const fixture of fixtures) {
  for (const [activity, timestamp] of fixture.events) {
    const values = {
      eventID: String(++eventId), 'case Spend area text': 'Synthetic, "quoted" area',
      'case Company': 'SYNTHETIC-COMPANY', 'case Document Type': 'Standard PO',
      'case Sub spend area text': 'Synthetic testing', 'case Purchasing Document': fixture.order || fixture.id.split('_')[0],
      'case Purch. Doc. Category name': 'Purchase order', 'case Vendor': 'SYNTHETIC-VENDOR',
      'case Item Type': 'Standard', 'case Item Category': '3-way match, invoice after GR',
      'case Spend classification text': 'SYNTHETIC', 'case Source': 'SYNTHETIC-TESTS',
      'case Name': 'SYNTHETIC-VENDOR', 'case GR-Based Inv. Verif.': 'true',
      'case Item': fixture.item || '00010', 'case concept:name': fixture.id, 'case Goods Receipt': 'true',
      'event User': 'SYNTHETIC-USER', 'event org:resource': 'SYNTHETIC-RESOURCE',
      'event concept:name': activity, 'event Cumulative net worth (EUR)': '0.0', 'event time:timestamp': timestamp,
    };
    rows.push(headers.map(name => quote(values[name.trim()])).join(','));
  }
}
writeFileSync(resolve(here,'synthetic-events.csv'), `${headers.map(quote).join(',')}\r\n${rows.join('\r\n')}\r\n`);
writeFileSync(resolve(here,'expected.json'), `${JSON.stringify({
  synthetic: true, purpose: 'Isolated pipeline boundary tests; not historical observations',
  cases: fixtures.length, events: rows.length,
  expected: Object.fromEntries(fixtures.map(fixture => [fixture.id, { ...fixture.expected, event_count: fixture.events.length }])),
},null,2)}\n`);
console.log(`Created ${fixtures.length} synthetic cases and ${rows.length} events.`);
