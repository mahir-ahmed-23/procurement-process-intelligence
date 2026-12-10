/** Check local Markdown destinations without contacting external websites. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skip = new Set(['.git', 'node_modules', 'raw', 'runtime']);
const files = [];
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(target);
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(target);
  }
}
await walk(root);
let checked = 0;
const errors = [];
for (const file of files) {
  const text = await fs.readFile(file, 'utf8');
  for (const match of text.matchAll(/!?\[[^\]\n]*\]\((<[^>]+>|[^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    let target = match[1].replace(/^<|>$/g, '');
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
    target = decodeURIComponent(target.split('#')[0].split('?')[0]);
    if (!target) continue;
    const resolved = path.resolve(path.dirname(file), target);
    checked++;
    try {
      if (!resolved.startsWith(root + path.sep) && resolved !== root) throw new Error('outside repository');
      await fs.access(resolved);
    } catch {
      errors.push(`${path.relative(root, file)} → ${target}`);
    }
  }
}
console.log(JSON.stringify({ status: errors.length ? 'FAIL' : 'PASS', markdownFiles: files.length, checkedLocalLinks: checked, broken: errors }, null, 2));
if (errors.length) process.exitCode = 1;
