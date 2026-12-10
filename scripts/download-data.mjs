#!/usr/bin/env node
/** Download the publisher's immutable CSV release and verify its bytes.
 * Requirements: Node.js 20+ and curl (included with macOS).
 * No npm dependencies, Python, or paid services are used.
 */
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, open, rename, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createInflateRaw } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const directory = resolve(root, 'data/raw');
const SOURCE_URL = 'https://icpmconference.org/2019/wp-content/uploads/sites/6/2019/02/BPIChallenge2019CSV.zip';
const archive = resolve(directory, 'BPIChallenge2019CSV.zip');
const csv = resolve(directory, 'BPI_Challenge_2019.csv');
const expected = {
  archive: { bytes: 36720297, sha256: '372b5a15c30f4a21b370db25b1912cc60ad1104d4198cfd34f8aecb2f4c2425a' },
  csv: { bytes: 527457189, sha256: '7d592fb425690d13011d1b874fe2af63f61a66acfc368ecf87b4ed266e6cdb00' },
};

async function verified(path, specification) {
  if (!existsSync(path)) return false;
  if ((await stat(path)).size !== specification.bytes) return false;
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex') === specification.sha256;
}

async function download() {
  const partial = archive + '.download';
  await rm(partial, { force: true });
  console.log('Downloading the official BPI Challenge 2019 CSV archive (36.7 MB).');
  await new Promise((resolvePromise, reject) => {
    const child = spawn('curl', ['--fail', '--location', '--retry', '2', '--connect-timeout', '30', '--max-time', '600', '--output', partial, SOURCE_URL], { stdio: 'inherit' });
    child.on('error', error => reject(new Error(`Cannot run curl: ${error.message}`)));
    child.on('close', code => code === 0 ? resolvePromise() : reject(new Error(`Download failed; curl exit code ${code}.`)));
  });
  if (!await verified(partial, expected.archive)) {
    await rm(partial, { force: true });
    throw new Error('The archive does not match the pinned publisher checksum. No data was extracted.');
  }
  await rename(partial, archive);
}

// This fixed publisher archive contains one deflated CSV. Read the ZIP central
// directory to support its data descriptor, and never use an entry path as an
// output path. Extraction is allowed only after the archive checksum passes.
async function extractVerifiedArchive() {
  const handle = await open(archive, 'r');
  let start, compressedSize;
  try {
    const size = (await handle.stat()).size;
    const tailSize = Math.min(size, 65557);
    const tail = Buffer.alloc(tailSize);
    await handle.read(tail, 0, tail.length, size - tailSize);
    let end = -1;
    for (let i = tail.length - 22; i >= 0; i--) {
      if (tail.readUInt32LE(i) === 0x06054b50) { end = i; break; }
    }
    if (end < 0 || tail.readUInt16LE(end + 10) !== 1) throw new Error('Unexpected publisher ZIP structure.');
    const centralOffset = tail.readUInt32LE(end + 16);
    const centralSize = tail.readUInt32LE(end + 12);
    if (centralSize > 65536 || centralOffset + centralSize > size) throw new Error('Invalid ZIP central directory.');
    const central = Buffer.alloc(centralSize);
    await handle.read(central, 0, central.length, centralOffset);
    if (central.readUInt32LE(0) !== 0x02014b50 || central.readUInt16LE(10) !== 8) throw new Error('Unexpected ZIP compression.');
    compressedSize = central.readUInt32LE(20);
    const uncompressedSize = central.readUInt32LE(24);
    const nameLength = central.readUInt16LE(28);
    const name = central.subarray(46, 46 + nameLength).toString('utf8');
    if (name !== 'BPI_Challenge_2019.csv' || uncompressedSize !== expected.csv.bytes) throw new Error('Unexpected ZIP contents.');
    const localOffset = central.readUInt32LE(42);
    const local = Buffer.alloc(30);
    await handle.read(local, 0, 30, localOffset);
    if (local.readUInt32LE(0) !== 0x04034b50) throw new Error('Invalid ZIP local header.');
    start = localOffset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    if (start + compressedSize > centralOffset) throw new Error('Invalid ZIP entry bounds.');
  } finally {
    await handle.close();
  }
  const partial = csv + '.extracting';
  try {
    await pipeline(createReadStream(archive, { start, end: start + compressedSize - 1 }), createInflateRaw(), createWriteStream(partial));
    if (!await verified(partial, expected.csv)) throw new Error('Extracted CSV checksum mismatch.');
    await rename(partial, csv);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
}

async function main() {
  const flags = process.argv.slice(2);
  if (flags.some(flag => flag !== '--verify-only')) throw new Error('Usage: node scripts/download-data.mjs [--verify-only]');
  await mkdir(directory, { recursive: true });
  if (await verified(csv, expected.csv)) {
    console.log('CSV verified: 527,457,189 bytes; SHA-256 matches the pinned original.');
    return;
  }
  if (flags.includes('--verify-only')) throw new Error('CSV is missing or does not match the pinned checksum.');
  if (!await verified(archive, expected.archive)) await download();
  await extractVerifiedArchive();
  console.log('CSV extracted and verified. The PostgreSQL loader imports it as Windows-1252.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
