/** Validate import structure, traceability, file references and exact CSV round trip. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from '../tests/lib/csv.mjs';
import { csv, importRows, markdown, validateBacklog } from './lib.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '..');
const source = await readFile(resolve(directory, 'backlog.json'), 'utf8');
const backlog = JSON.parse(source);
const counts = validateBacklog(backlog);
const expected = importRows(backlog);
const csvPath = resolve(directory, 'procurement-backlog.csv');
const csvText = await readFile(csvPath, 'utf8');
assert.equal(csvText, csv(expected), 'CSV is stale; regenerate it from the backlog');
assert.equal(await readFile(resolve(directory, 'BACKLOG.md'), 'utf8'), markdown(backlog), 'Readable backlog is stale');
const actual = [];
for await (const row of records(csvPath)) actual.push(row);
assert.deepEqual(actual, expected, 'CSV round trip changed a value');
const requirements = await readFile(resolve(root, 'docs/ba/REQUIREMENTS_TRACEABILITY.md'), 'utf8');
const uat = await readFile(resolve(root, 'docs/ba/UAT_PLAN.md'), 'utf8');
const referenced = new Set();
for (const story of backlog.stories) {
  assert(requirements.includes(`| ${story.requirement} |`), `Missing ${story.requirement}`);
  assert(uat.includes(`| ${story.uat} |`), `Missing ${story.uat}`);
  for (const path of story.artifacts) {
    // validation.json is this command's output; it is created only after all checks pass.
    if (path !== 'jira/validation.json') await access(resolve(root, path));
    referenced.add(path);
  }
}
const parentsSeen = new Set();
for (const row of actual) {
  if (row['Work type'] === 'Epic') parentsSeen.add(row['Work item ID']);
  else assert(parentsSeen.has(row.Parent), 'A child appears before its parent');
  assert.equal(row.Status, 'To Do');
  assert(!/[\s,]/.test(row.Labels), 'Labels must be single whitespace-free values');
}
const sha = text => createHash('sha256').update(text).digest('hex');
const report = {
  schema_version: 1,
  status: 'PASS',
  ...counts,
  requirement_work_type: backlog.requirement_issue_type,
  rows: actual.length,
  artifact_references: referenced.size,
  csv_sha256: sha(csvText),
  source_sha256: sha(source),
  checks: ['unique IDs and portfolio references', 'Epic to Task hierarchy with user-story content', 'parents before children', 'complete requirement and UAT mappings', 'non-circular dependencies', 'criteria and priority rationale', 'repository artifacts exist', 'CSV text and newlines round trip exactly', 'readable backlog matches source', 'initial acceptance statuses are To Do'],
  live_jira_creation: 'NOT_COVERED_BY_THIS_CHECK',
  live_evidence: 'jira/live-verification.json',
  native_board_inspection: 'NOT_COVERED_BY_THIS_CHECK',
  business_user_acceptance: 'NOT_COVERED_BY_THIS_CHECK',
  limitation: 'Local structure validation does not contact Jira. Consult the separate live verification record for actual creation, hierarchy and dependency checks; neither this result nor API verification establishes native UI rendering or stakeholder acceptance.'
};
await writeFile(resolve(directory, 'validation.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
