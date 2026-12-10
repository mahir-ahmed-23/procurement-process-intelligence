/** Regression checks for failures that an XML-only check would miss. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const scripts = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(scripts, "..");
const temporary = await fs.mkdtemp(
  path.join(os.tmpdir(), "procurement-tableau-test-"),
);
const workbookName = "Procurement_Process_Intelligence.twb";
const original = await fs.readFile(path.join(source, workbookName), "utf8");
const results = [];

function validate(expected) {
  const run = spawnSync(
    "java",
    [
      path.join(scripts, "ValidateWorkbook.java"),
      path.join(temporary, workbookName),
      path.join(source, "schema/twb_2026.2.0.xsd"),
    ],
    { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
  );
  assert.equal(
    run.status,
    1,
    `Expected rejection; received ${run.status}: ${run.stderr}`,
  );
  const report = JSON.parse(run.stdout);
  assert(
    report.errors.some((message) => message.includes(expected)),
    `Missing expected finding: ${expected}`,
  );
  results.push({ defect: expected, result: "correctly_rejected" });
}

try {
  await fs.cp(path.join(source, "Data"), path.join(temporary, "Data"), {
    recursive: true,
  });
  await fs.copyFile(
    path.join(source, "Procurement_Process_Intelligence.twbx"),
    path.join(temporary, "Procurement_Process_Intelligence.twbx"),
  );

  const brokenSheet = original.replace(
    'type-v2="visual" name="Items in scope"',
    'type-v2="visual" name="Missing worksheet"',
  );
  assert.notEqual(brokenSheet, original, "Mutation target not found");
  await fs.writeFile(path.join(temporary, workbookName), brokenSheet);
  validate("Missing dashboard worksheet Missing worksheet");

  const brokenCalculation = original.replace(
    'formula="[eligible]"',
    'formula="[field_that_does_not_exist]"',
  );
  assert.notEqual(
    brokenCalculation,
    original,
    "Calculation mutation target not found",
  );
  await fs.writeFile(path.join(temporary, workbookName), brokenCalculation);
  validate("Unresolved calculated-field reference");

  await fs.writeFile(path.join(temporary, workbookName), original);
  const csv = path.join(temporary, "Data/case_metrics.csv");
  const originalData = await fs.readFile(csv, "utf8");
  // PostgreSQL quotes only fields that need quoting. Match either valid header
  // spelling and assert that a defect was actually injected before testing it.
  const brokenHeader = originalData.replace(/^"?case_id"?(?=,)/, "wrong_identifier");
  assert.notEqual(brokenHeader, originalData, "CSV header mutation target not found");
  await fs.writeFile(csv, brokenHeader);
  validate("CSV header mismatch");

  console.log(
    JSON.stringify({ status: "PASS", negative_tests: results }, null, 2),
  );
} finally {
  await fs.rm(temporary, { recursive: true, force: true });
}
