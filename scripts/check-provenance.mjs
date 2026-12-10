#!/usr/bin/env node
/** Reject stale SQL outputs or evidence after a pipeline/code change. */
import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = async path => {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest('hex');
};
const readJson = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const run = await readJson('data/processed/run-summary.json');
const evidence = await readJson('evidence/sql/execution.json');
assert.deepEqual(run, evidence, 'Published data manifest and native execution evidence differ');
assert.equal(run.status, 'passed');
assert.equal(run.publicationComplete, true, 'The complete export set was not installed');
assert.equal(run.synthetic, false, 'Synthetic data cannot be the historical release');
assert.equal(run.sourceSha256, '7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00');
const names = ['case_metrics.csv', 'stage_metrics.csv', 'event_detail.csv',
  'spend_area_summary.csv', 'cohort_summary.csv', 'monthly_creation_summary.csv'];
assert.deepEqual(run.files.map(file => file.name).sort(), [...names].sort());
for (const file of run.files) {
  const path = resolve(root, 'data/processed', file.name);
  assert.equal((await stat(path)).size, file.bytes, `Output size changed: ${file.name}`);
  assert.equal(await digest(path), file.sha256, `Output checksum changed: ${file.name}`);
}
const implementation = ['scripts/run-pipeline.mjs', 'sql/01_source.sql',
  'sql/02_transform.sql', 'sql/03_analysis.sql', 'sql/04_assertions.sql'];
assert.deepEqual(run.implementationFiles.map(file => file.name).sort(), [...implementation].sort());
for (const file of run.implementationFiles) {
  assert.equal(await digest(resolve(root, file.name)), file.sha256,
    `Execution evidence is stale for ${file.name}; rerun the native pipeline`);
}
assert.equal(run.sourceEvents, 1595923);
assert.equal(run.sourceCases, 251734);
assert.equal(run.scopedCases, 15182);
assert.equal(run.scopedEvents, 319233);
assert.equal(run.eligibleCases, 5984);
assert.equal(run.stageRows, 17952);
console.log('PASS: all six analytical exports and all five executed implementation files match the native PostgreSQL evidence.');
