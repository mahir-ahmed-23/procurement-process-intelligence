import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { prepareHistoricalExport, restoreGzip } from '../scripts/prepare-data.mjs';

const descriptor = bytes => ({ bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'procurement data prepare '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const csv = Buffer.from('case_id,activity\n00001,"Receipt, partial"\n00002,"Quoted ""text"""\n');
  const gzip = gzipSync(csv, { level: 9 });
  const archive = join(dir, 'events.csv.gz');
  const output = join(dir, 'events.csv');
  await writeFile(archive, gzip);
  return { dir, csv, gzip, options: { archive, output, compressed: descriptor(gzip), expanded: descriptor(csv) } };
}

test('fresh and concurrent preparation preserve exact CSV bytes and permit safe reuse', async t => {
  const { dir, csv, options } = await fixture(t);
  const results = await Promise.all([restoreGzip(options), restoreGzip(options)]);
  assert.ok(results.includes('restored'));
  assert.deepEqual(await readFile(options.output), csv);
  assert.equal(await restoreGzip(options), 'already verified');
  assert.deepEqual((await readdir(dir)).sort(), ['events.csv', 'events.csv.gz']);
});

test('unexpected existing output is preserved instead of overwritten', async t => {
  const { csv, options } = await fixture(t);
  const userData = Buffer.alloc(csv.length, 'x');
  await writeFile(options.output, userData);
  await assert.rejects(restoreGzip(options), /Size mismatch|Checksum mismatch/);
  assert.deepEqual(await readFile(options.output), userData);
});

test('packaging manifests must match the native SQL export and fixed filenames', async t => {
  const { dir, csv, gzip } = await fixture(t);
  const data = join(dir, 'data', 'processed');
  await mkdir(data, { recursive: true });
  const manifest = {
    schema_version: 1,
    archive: { name: 'event_detail.csv.gz', ...descriptor(gzip) },
    expanded: { name: 'event_detail.csv', ...descriptor(csv) },
  };
  await writeFile(join(data, 'event_detail.csv.gz'), gzip);
  await writeFile(join(data, 'run-summary.json'), JSON.stringify({ files: [manifest.expanded] }));
  await writeFile(join(data, 'compression.json'), JSON.stringify(manifest));
  assert.equal(await prepareHistoricalExport(dir), 'restored');
  assert.deepEqual(await readFile(join(data, 'event_detail.csv')), csv);
  await rm(join(data, 'event_detail.csv'));
  const mismatches = [
    { ...manifest, schema_version: 2 },
    { ...manifest, archive: { ...manifest.archive, name: '../unrelated.csv.gz' } },
    { ...manifest, expanded: { ...manifest.expanded, sha256: '0'.repeat(64) } },
  ];
  for (const invalid of mismatches) {
    await writeFile(join(data, 'compression.json'), JSON.stringify(invalid));
    await assert.rejects(prepareHistoricalExport(dir), /does not match the native SQL export evidence/);
  }
  assert.deepEqual((await readdir(data)).sort(), ['compression.json', 'event_detail.csv.gz', 'run-summary.json']);
});

test('archive corruption fails even when an expanded output already exists', async t => {
  const { csv, gzip, options } = await fixture(t);
  await writeFile(options.output, csv);
  gzip[12] ^= 1;
  await writeFile(options.archive, gzip);
  await assert.rejects(restoreGzip(options), /Checksum mismatch/);
  assert.deepEqual(await readFile(options.output), csv);
});

test('truncated gzip never publishes a partial output and cleans temporary files', async t => {
  const { dir, gzip, options } = await fixture(t);
  const truncated = gzip.subarray(0, gzip.length - 5);
  await writeFile(options.archive, truncated);
  options.compressed = descriptor(truncated);
  await assert.rejects(restoreGzip(options));
  assert.deepEqual(await readdir(dir), ['events.csv.gz']);
});

test('expanded byte limit and checksum are enforced before publication', async t => {
  const { dir, options } = await fixture(t);
  await assert.rejects(restoreGzip({ ...options, expanded: { ...options.expanded, bytes: 5 } }), /byte limit/);
  await assert.rejects(restoreGzip({ ...options, expanded: { ...options.expanded, sha256: '0'.repeat(64) } }), /checksum mismatch/);
  assert.deepEqual(await readdir(dir), ['events.csv.gz']);
});

test('symbolic-link output is refused without modifying its target', async t => {
  const { dir, csv, options } = await fixture(t);
  const target = join(dir, 'original.csv');
  await writeFile(target, csv);
  try {
    await symlink(target, options.output, 'file');
  } catch (error) {
    if (process.platform === 'win32' && error.code === 'EPERM') {
      t.skip('This Windows account cannot create file symbolic links');
      return;
    }
    throw error;
  }
  await assert.rejects(restoreGzip(options), /regular file/);
  assert.deepEqual(await readFile(target), csv);
});
