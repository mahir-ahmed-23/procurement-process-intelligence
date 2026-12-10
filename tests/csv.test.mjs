import test from 'node:test';
import assert from 'node:assert/strict';
import { csvRows } from './lib/csv.mjs';

async function read(text, chunkSize = 1) {
  const chunks = [];
  for (let offset = 0; offset < text.length; offset += chunkSize) chunks.push(text.slice(offset, offset + chunkSize));
  const result = [];
  for await (const row of csvRows(chunks)) result.push(row);
  return result;
}

test('quoted commas, doubled quotes and CRLF survive arbitrary chunk boundaries', async () => {
  const source = '\uFEFFid,description,value\r\n00020,"Parts, ""special""",0\r\n';
  for (const chunkSize of [1, 2, 7, 64]) {
    assert.deepEqual(await read(source, chunkSize), [
      ['id', 'description', 'value'], ['00020', 'Parts, "special"', '0'],
    ]);
  }
});

test('quoted line breaks are content; trailing blank field remains a field', async () => {
  assert.deepEqual(await read('a,b\n"line\r\nnext",'), [['a', 'b'], ['line\r\nnext', '']]);
});

test('empty quoted value and no terminal newline parse correctly', async () => {
  assert.deepEqual(await read('id,value\n1,""'), [['id', 'value'], ['1', '']]);
});

test('malformed quote sequences stop a validation run', async () => {
  for (const malformed of ['"unclosed', 'a"b,c', '"closed"x,c']) {
    await assert.rejects(read(malformed), /quote|quoted/i);
  }
});
