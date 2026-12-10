/** Stage PostgreSQL exports for validating the committed TWB; never rebuild the workbook. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tableau = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const source = path.resolve(tableau, "../data/processed");
const destination = path.join(tableau, "Data");
const names = ["case_metrics.csv", "stage_metrics.csv", "event_detail.csv"];
const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
const results = [];

await fs.mkdir(destination, { recursive: true });
for (const name of names) {
  const input = path.join(source, name);
  assert((await fs.stat(input)).isFile(), `Missing PostgreSQL output: ${name}`);
  const output = path.join(destination, name);
  await fs.copyFile(input, output);
  const expected = sha(await fs.readFile(input));
  assert.equal(
    sha(await fs.readFile(output)),
    expected,
    `Copied data differ: ${name}`,
  );
  results.push({ file: name, sha256: expected });
}
console.log(JSON.stringify({ status: "PASS", staged_data: results }, null, 2));
