import { createReadStream } from 'node:fs';

/** Strict, streaming CSV reader used only for independent release checks.
 * Keeps identifier text intact, handles escaped quotes and embedded newlines,
 * and rejects malformed records instead of silently shifting columns.
 */
export async function* csvRows(chunks) {
  let field = '', row = [], state = 'start', first = true, skipLF = false;
  for await (const chunk of chunks) {
    for (const character of chunk) {
      if (first) { first = false; if (character === '\uFEFF') continue; }
      if (skipLF) { skipLF = false; if (character === '\n') continue; }
      if (state === 'quoted') {
        if (character === '"') state = 'closed';
        else field += character;
        continue;
      }
      if (state === 'closed' && character === '"') {
        field += '"'; state = 'quoted'; continue;
      }
      if (character === ',') {
        row.push(field); field = ''; state = 'start'; continue;
      }
      if (character === '\r' || character === '\n') {
        row.push(field); yield row; row = []; field = ''; state = 'start';
        skipLF = character === '\r'; continue;
      }
      if (state === 'closed') throw new Error('Unexpected content after a closing CSV quote');
      if (character === '"') {
        if (state !== 'start') throw new Error('Unexpected quote inside an unquoted CSV field');
        state = 'quoted'; continue;
      }
      field += character; state = 'plain';
    }
  }
  if (state === 'quoted') throw new Error('Unclosed quoted CSV field');
  if (state !== 'start' || row.length) { row.push(field); yield row; }
}

async function* decodedChunks(path, encoding) {
  const decoder = new TextDecoder(encoding, { fatal: true });
  for await (const bytes of createReadStream(path)) yield decoder.decode(bytes, { stream: true });
  const tail = decoder.decode();
  if (tail) yield tail;
}

export async function* records(path, encoding = 'utf-8') {
  let header;
  let recordNumber = 0;
  for await (const row of csvRows(decodedChunks(path, encoding))) {
    recordNumber += 1;
    if (!header) {
      header = row.map(name => name.trim());
      if (header.some(name => !name) || new Set(header).size !== header.length) {
        throw new Error(`${path}: empty or duplicate column name`);
      }
      continue;
    }
    if (row.length !== header.length) {
      throw new Error(`${path}: record ${recordNumber} has ${row.length} fields; expected ${header.length}`);
    }
    yield Object.fromEntries(header.map((name, index) => [name, row[index]]));
  }
  if (!header) throw new Error(`${path}: empty CSV file`);
}
