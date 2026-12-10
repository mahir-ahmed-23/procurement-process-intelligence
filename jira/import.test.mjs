import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { csvRows } from '../tests/lib/csv.mjs';
import { csv, headers, importRows, validateBacklog } from './lib.mjs';

const baseline = JSON.parse(await readFile(new URL('./backlog.json', import.meta.url), 'utf8'));
const copy = () => structuredClone(baseline);

test('backlog has complete requirement coverage and supported hierarchy', () => {
  assert.deepEqual(validateBacklog(baseline), { epics: 4, stories: 18, requirements: 18 });
  const rows = importRows(baseline);
  assert.equal(rows.filter(row => row['Work type'] === 'Epic').length, 4);
  assert.equal(rows.filter(row => row['Work type'] === 'Task').length, 18);
  assert(rows.filter(row => row['Work type'] === 'Task').every(row => row.Description.includes('Acceptance criteria:')));
  const unsupported = copy(); unsupported.requirement_issue_type = 'Story';
  assert.throws(() => validateBacklog(unsupported), /must be Task/);
});
test('duplicate IDs and orphan parents are rejected', () => {
  const duplicate = copy(); duplicate.stories[0].id = duplicate.epics[0].id;
  assert.throws(() => validateBacklog(duplicate), /duplicate numeric ID/);
  const orphan = copy(); orphan.stories[0].parent = 999;
  assert.throws(() => validateBacklog(orphan), /existing epic/);
});
test('untraceable requirements and missing acceptance criteria are rejected', () => {
  const wrongUat = copy(); wrongUat.stories[0].uat = 'UAT-99';
  assert.throws(() => validateBacklog(wrongUat), /mapping/);
  const noCriteria = copy(); noCriteria.stories[0].acceptance = [];
  assert.throws(() => validateBacklog(noCriteria), /acceptance criteria/);
});
test('unknown and circular dependencies are rejected', () => {
  const missing = copy(); missing.stories[0].dependencies = ['PPI-R99'];
  assert.throws(() => validateBacklog(missing), /Unknown story dependency/);
  const cycle = copy(); cycle.stories[0].dependencies = ['PPI-R02'];
  assert.throws(() => validateBacklog(cycle), /Circular/);
});
test('invented work history and unsafe repository paths are rejected', () => {
  const done = copy(); done.stories[0].status = 'Done';
  assert.throws(() => validateBacklog(done), /centrally fixed/);
  const outside = copy(); outside.stories[0].artifacts = ['../private.txt'];
  assert.throws(() => validateBacklog(outside), /Unsafe/);
});
test('quotes, commas, Unicode and multiline criteria survive CSV serialization', async () => {
  const variant = copy();
  variant.stories[0].acceptance[0] = 'Given a value "quoted, correctly", when parsing café data\nthen preserve both lines.';
  const rows = importRows(variant);
  const encoded = csv(rows);
  const decoded = [];
  // Deliberately split a doubled quotation mark across chunks.
  const split = encoded.indexOf('""quoted') + 1;
  for await (const row of csvRows([encoded.slice(0, split), encoded.slice(split)])) decoded.push(row);
  assert.deepEqual(decoded[0], headers);
  assert.deepEqual(decoded.slice(1), rows.map(row => headers.map(header => row[header])));
});
