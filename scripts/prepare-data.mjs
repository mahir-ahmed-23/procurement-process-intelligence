#!/usr/bin/env node
/** Restore the compressed historical export without changing its verified bytes. */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { link, lstat, mkdtemp, readFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGunzip } from 'node:zlib';

async function regularFile(path, optional = false) {
  try {
    const info = await lstat(path);
    if (!info.isFile()) throw new Error(`Expected a regular file, not a link or directory: ${path}`);
    return info;
  } catch (error) {
    if (optional && error.code === 'ENOENT') return null;
    throw error;
  }
}

async function verifyFile(path, expected, optional = false) {
  const info = await regularFile(path, optional);
  if (!info) return false;
  if (info.size !== expected.bytes) throw new Error(`Size mismatch: ${path}`);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  if (hash.digest('hex') !== expected.sha256) throw new Error(`Checksum mismatch: ${path}`);
  return true;
}

function checkedStream(expected, label) {
  const hash = createHash('sha256');
  let bytes = 0;
  return new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;
      if (bytes > expected.bytes) return callback(new Error(`${label} exceeds the declared byte limit`));
      hash.update(chunk);
      callback(null, chunk);
    },
    flush(callback) {
      if (bytes !== expected.bytes) return callback(new Error(`${label} size mismatch`));
      if (hash.digest('hex') !== expected.sha256) return callback(new Error(`${label} checksum mismatch`));
      callback();
    },
  });
}

/** Exported for isolated tests. Publication never replaces an existing path. */
export async function restoreGzip({ archive, output, compressed, expanded }) {
  for (const expected of [compressed, expanded]) {
    if (!Number.isSafeInteger(expected.bytes) || expected.bytes < 1 || !/^[a-f0-9]{64}$/.test(expected.sha256)) {
      throw new Error('Invalid compression manifest');
    }
  }
  await verifyFile(archive, compressed);
  if (await verifyFile(output, expanded, true)) return 'already verified';

  const temporary = await mkdtemp(join(dirname(output), '.event-detail-'));
  const candidate = join(temporary, 'verified.csv');
  try {
    await pipeline(
      createReadStream(archive),
      checkedStream(compressed, 'Compressed export'),
      createGunzip(),
      checkedStream(expanded, 'Expanded export'),
      createWriteStream(candidate, { flags: 'wx' }),
    );
    try {
      // Same-directory hard-link creation is atomic and fails if output exists.
      // It exposes only the complete, verified file, including on Windows NTFS.
      await link(candidate, output);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      // Another preparer may have finished first. Accept only identical bytes.
      await verifyFile(output, expanded);
      return 'already verified';
    }
    return 'restored';
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

export async function prepareHistoricalExport(root) {
  const directory = resolve(root, 'data/processed');
  const packaging = JSON.parse(await readFile(join(directory, 'compression.json'), 'utf8'));
  const run = JSON.parse(await readFile(join(directory, 'run-summary.json'), 'utf8'));
  const source = run.files.find(file => file.name === 'event_detail.csv');
  if (packaging.schema_version !== 1 || packaging.archive.name !== 'event_detail.csv.gz'
    || packaging.expanded.name !== 'event_detail.csv' || !source
    || packaging.expanded.bytes !== source.bytes || packaging.expanded.sha256 !== source.sha256) {
    throw new Error('Compression manifest does not match the native SQL export evidence');
  }
  return restoreGzip({
    archive: join(directory, packaging.archive.name),
    output: join(directory, packaging.expanded.name),
    compressed: packaging.archive,
    expanded: packaging.expanded,
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length > 2) throw new Error('Usage: node scripts/prepare-data.mjs');
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    console.log(`PASS: event_detail.csv ${await prepareHistoricalExport(root)}; original SQL export bytes preserved.`);
  } catch (error) {
    console.error(`Data preparation failed: ${error.message}`);
    process.exitCode = 1;
  }
}
