// Independent source audit. This does not create the analytical Tableau tables.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { records } from './lib/csv.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'data/raw/BPI_Challenge_2019.csv');
process.on('uncaughtException', error => {
  mkdirSync(resolve(root, 'evidence'), { recursive: true });
  writeFileSync(resolve(root, 'evidence/source-review.json'), `${JSON.stringify({
    purpose: 'Independent source review', status: 'failed', error: error.message,
  }, null, 2)}\n`);
  console.error(error); process.exitCode = 1;
});
const identities = new Set(), cases = new Map(), anomalies = new Map();
const attributes = ['case Item Category', 'case Company', 'case Spend area text', 'case Vendor', 'case Purchasing Document', 'case Item', 'case Goods Receipt', 'case GR-Based Inv. Verif.'];
const sourceTotals = { events: 0, duplicateEventIds: 0, emptyCaseIds: 0, conflictingCaseAttributeEvents: 0, invalidTimestampEvents: 0 };
const categoryCounts = {}, creationYears = {};
let ties = 0, decreasingTimestamps = 0;

function increment(object, key) { object[key] = (object[key] || 0) + 1; }
function numericTime(text) {
  const match = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(text);
  if (!match) return null;
  const [, day, month, year, hour, minute, second, millisecond] = match;
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${second}.${millisecond}`;
  // UTC here is only a timezone-independent numerical encoding of naive source
  // wall-clock values. The source is not being claimed to contain UTC timestamps.
  const value = Date.parse(`${iso}Z`);
  return Number.isFinite(value) && new Date(value).toISOString() === `${iso}Z` ? value : null;
}

for await (const row of records(source, 'windows-1252')) {
  sourceTotals.events += 1;
  if (identities.has(row.eventID)) sourceTotals.duplicateEventIds += 1;
  identities.add(row.eventID);
  const id = row['case concept:name'];
  if (!id) sourceTotals.emptyCaseIds += 1;
  const signature = JSON.stringify(attributes.map(name => row[name]));
  const time = numericTime(row['event time:timestamp']);
  if (time === null) sourceTotals.invalidTimestampEvents += 1;
  let item = cases.get(id);
  if (!item) {
    item = { signature, category: row['case Item Category'], count: 0, lastTime: null, timestampSet: new Set() };
    cases.set(id, item);
    increment(categoryCounts, item.category);
  }
  if (item.signature !== signature) sourceTotals.conflictingCaseAttributeEvents += 1;
  item.count += 1;
  if (time !== null) {
    if (item.timestampSet.has(time)) ties += 1;
    item.timestampSet.add(time);
    if (item.lastTime !== null && time < item.lastTime) decreasingTimestamps += 1;
    item.lastTime = time;
  }
  const year = row['event time:timestamp'].slice(6, 10);
  const activity = row['event concept:name'];
  if (activity === 'Create Purchase Order Item') increment(creationYears, year);
  if (Number(year) < 2017 || Number(year) > 2019) {
    const key = `${year} | ${item.category} | ${activity}`;
    let anomaly = anomalies.get(key);
    if (!anomaly) { anomaly = { year, category: item.category, activity, events: 0, cases: new Set() }; anomalies.set(key, anomaly); }
    anomaly.events += 1; anomaly.cases.add(id);
  }
}

const result = {
  purpose: 'Independent source review; does not replace the SQL transformation',
  source: 'data/raw/BPI_Challenge_2019.csv',
  sourceEncoding: 'windows-1252',
  totals: { ...sourceTotals, cases: cases.size },
  categoryCaseCounts: categoryCounts,
  purchaseOrderItemCreationYears: creationYears,
  equalTimestampEventsWithinCase: ties,
  decreasingTimestampEventsWithinCaseInFileOrder: decreasingTimestamps,
  dateContextExceptions: [...anomalies.values()].map(({ cases, ...other }) => ({ ...other, cases: cases.size })),
  dateContextExceptionDefinition: 'Year before 2017 or after 2019; review flag, not proof that a source event is invalid',
  timestampSemantics: 'No timezone in source CSV; epoch values used internally only as numerical encodings of naive timestamps',
  checks: {
    exactPublisherEvents: sourceTotals.events === 1595923,
    exactPublisherCases: cases.size === 251734,
    eventIdsUnique: sourceTotals.duplicateEventIds === 0,
    caseIdsPresent: sourceTotals.emptyCaseIds === 0,
    relevantCaseAttributesConsistent: sourceTotals.conflictingCaseAttributeEvents === 0,
    validTimestampSyntaxAndCalendarDates: sourceTotals.invalidTimestampEvents === 0,
  },
};
result.status = Object.values(result.checks).every(value => value) ? 'passed' : 'failed';
mkdirSync(resolve(root, 'evidence'), { recursive: true });
writeFileSync(resolve(root, 'evidence/source-review.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
if (Object.values(result.checks).some(value => !value)) process.exitCode = 1;
