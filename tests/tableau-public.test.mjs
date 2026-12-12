import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { publicOutput } from '../tableau/scripts/public-output.mjs';

const run = promisify(execFile);
async function workspace(t) {
  const dir = await mkdtemp(join(tmpdir(), 'tableau public '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// These fingerprints identify the reviewed inputs to the public workbook.
// Change them only after reconciling and republishing the affected data.
const exports = [
  ['summary', 'purchasing_summary.csv', '35bd1d3be43312f683d7bbe0390eb7b1974f51e8856b688fd6b594960f29fc58'],
  ['history', 'item_history.csv', '3d68f948e88583a59d7798276c648ac6a29753b9a4c7f4141a7c81d04cd3b260'],
];

for (const [name, filename, expected] of exports) {
  test(`Tableau Public reproduces the reviewed ${filename} from SQL exports`, async t => {
    const script = fileURLToPath(new URL(`../tableau/scripts/prepare-public-${name}.mjs`, import.meta.url));
    const output = join(await workspace(t), 'Data', filename);
    await run(process.execPath, [script, output]);
    const hash = createHash('sha256');
    for await (const bytes of createReadStream(output)) hash.update(bytes);
    assert.equal(hash.digest('hex'), expected, `Reconcile changed Tableau input: ${filename}`);
  });
}

test('Tableau exports refuse SQL source files and aliases', async t => {
  const dir = await workspace(t);
  const source = join(dir, 'processed');
  const original = join(source, 'case_metrics.csv');
  await mkdir(source);
  await writeFile(original, 'case_id\n0001\n');
  await assert.rejects(publicOutput(source, original), /outside the SQL source directory/);
  const alias = join(dir, 'alias');
  await symlink(source, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(publicOutput(source, join(alias, 'copy.csv')), /outside the SQL source directory/);
  const copy = join(dir, 'linked.csv');
  await link(original, copy);
  await assert.rejects(publicOutput(source, copy), /regular file without links/);
});
