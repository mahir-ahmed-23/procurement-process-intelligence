import assert from 'node:assert/strict';
import { lstat, mkdir, realpath } from 'node:fs/promises';
import path from 'node:path';

/** Keep both Tableau exports separate from the verified SQL files, even via links. */
export async function publicOutput(source, destination) {
  const output = path.resolve(destination);
  const parent = path.dirname(output);
  await mkdir(parent, { recursive: true });
  const relative = path.relative(await realpath(source), await realpath(parent));
  assert(relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative),
    'Choose an output outside the SQL source directory');
  try {
    const existing = await lstat(output);
    assert(existing.isFile() && existing.nlink === 1, 'Output must be a regular file without links');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return output;
}
