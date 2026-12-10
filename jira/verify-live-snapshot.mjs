/** Verify the dated Jira API snapshot against the source; never calls or mutates Jira. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { validateBacklog } from './lib.mjs';

const directory = new URL('.', import.meta.url);
let privateCaptureFilesChecked = 0;
async function validatePrivateCapture(capture) {
  assert(capture.file.startsWith('evidence/jira/') && !capture.file.split('/').includes('..'));
  assert(/^[a-f0-9]{64}$/.test(capture.sha256), 'Invalid private capture checksum');
  assert.equal(capture.distribution, 'private-review-package');
  assert.equal(capture.public_capture_bytes, false);
  try {
    const bytes = await readFile(new URL('../' + capture.file, directory));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), capture.sha256, 'Private capture changed');
    privateCaptureFilesChecked++;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // A public checkout deliberately omits these bytes. Metadata validation
    // cannot establish the contents of a private capture that is not present.
  }
}
const sourceText = await readFile(new URL('backlog.json', directory), 'utf8');
const snapshotText = await readFile(new URL('live-snapshot.json', directory), 'utf8');
const source = JSON.parse(sourceText), snapshot = JSON.parse(snapshotText);
const mapping = JSON.parse(await readFile(new URL('live-key-map.json', directory), 'utf8')).items;
const reviewText = await readFile(new URL('../evidence/jira/requirement-review.json', directory), 'utf8');
const review = JSON.parse(reviewText);
assert.equal(review.requirements.length, 18);
assert.equal(new Set(review.requirements.map(item => item.reference)).size, 18);
const byReference = new Map(review.requirements.map(item => [item.reference, item]));
assert.equal(review.screenshots.length, 1);
assert.equal(review.capture_distribution.policy, 'private-review-package');
assert.equal(review.capture_distribution.public_capture_bytes, false);
for (const screenshot of review.screenshots) await validatePrivateCapture(screenshot);
validateBacklog(source);
assert.equal(snapshot.complete, true, 'Snapshot pagination must be complete');
assert.equal(snapshot.project_key, 'KAN');
assert.equal(snapshot.issues.length, 22);
assert.equal(new Set(snapshot.issues.map(item => item.key)).size, 22);
assert.equal(Object.keys(mapping).length, 22);
const byKey = new Map(snapshot.issues.map(item => [item.key, item]));
const repository = snapshot.public_repository;
assert.equal(repository.url, 'https://github.com/mahir-ahmed-23/procurement-process-intelligence');
assert(/^[a-f0-9]{40}$/.test(repository.first_published_commit));
assert.equal(repository.linked_items, snapshot.issues.length);
assert.equal(repository.native_capture_bytes_distributed, false);
const linkedPaths = new Set();
let linkedFileOccurrences = 0;
for (const live of snapshot.issues) {
  assert(live.description.includes(`[Procurement Process Intelligence](${repository.url})`));
  assert(!/will be added after publication/i.test(live.description));
  for (const match of live.description.matchAll(/\]\((https:\/\/github\.com\/[^)\s]+)\)/g)) {
    if (match[1] === repository.url) continue;
    const prefix = repository.url + '/blob/main/';
    assert(match[1].startsWith(prefix), `Unexpected repository link in ${live.key}`);
    const path = match[1].slice(prefix.length);
    assert(path && !path.startsWith('/') && !path.split('/').includes('..'));
    assert(!/\.jpe?g$/i.test(path), 'Private native capture must not be linked as a public file');
    assert.notEqual(path, 'data/processed/event_detail.csv', 'Link the shipped gzip, not the ignored runtime CSV');
    await readFile(new URL('../' + path, directory));
    linkedPaths.add(path);
    linkedFileOccurrences++;
  }
}
assert.deepEqual([...linkedPaths].sort(), repository.linked_file_paths);
assert.equal(linkedFileOccurrences, repository.linked_file_occurrences);
let criteria = 0;
for (const item of [...source.epics, ...source.stories]) {
  const key = mapping[item.reference]?.key;
  const live = byKey.get(key);
  assert(live, `Missing ${item.reference}`);
  assert.equal(live.url, mapping[item.reference].url);
  assert.equal(live.summary, `[${item.reference}] ${item.summary}`);
  assert.equal(live.priority, item.priority);
  assert.equal(live.type, item.story ? source.requirement_issue_type : 'Epic');
  assert(live.labels.includes(item.reference.toLowerCase()));
  assert(live.labels.includes('procurement-process-intelligence'));
  const assessment = item.story ? byReference.get(item.reference) : null;
  const expectedStatus = assessment?.target ?? (item.reference === 'PPI-E01' ? 'Done' : 'To Do');
  assert.equal(live.status, expectedStatus);
  if (assessment) {
    assert.equal(assessment.key, key);
    assert(assessment.findings.length >= 2 && assessment.evidence.length > 0);
    for (const path of assessment.evidence) {
      assert(!path.startsWith('/') && !path.split('/').includes('..'));
      await readFile(new URL('../' + path, directory));
    }
    if (live.status === 'Done') {
      assert.equal(assessment.own_criteria, 'PASS');
      assert.equal(assessment.remaining.length, 0);
      for (const dependency of item.dependencies) assert.equal(byKey.get(mapping[dependency].key).status, 'Done', `Unmet prerequisite for ${key}`);
    } else assert(assessment.remaining.length > 0, `Missing reason for open ${key}`);
  }
  if (item.story) {
    const epic = source.epics.find(epic => epic.id === item.parent);
    assert.equal(live.parent, mapping[epic.reference].key, `Parent for ${key}`);
    for (const text of [item.story, item.requirement, item.uat, item.rationale, ...item.acceptance, ...item.artifacts]) {
      assert(live.description.includes(text), `Missing description content for ${key}: ${text}`);
    }
    for (const path of item.artifacts) {
      assert(live.description.includes(`[${path}](${repository.url}/blob/main/${path})`), `Missing public artifact link for ${key}: ${path}`);
    }
    criteria += item.acceptance.length;
  } else {
    assert.equal(live.parent, null);
    assert(live.description.includes(item.description));
    assert(live.description.includes(item.outcome));
  }
}
const expected = source.stories.flatMap(item => item.dependencies.map(reference => `${mapping[reference].key}->${mapping[item.reference].key}`)).sort();
const actual = snapshot.dependencies.map(link => `${link.from}->${link.to}`).sort();
assert.equal(new Set(actual).size, actual.length, 'Duplicate dependency');
assert.equal(new Set(snapshot.dependencies.map(link => link.id)).size, actual.length, 'Duplicate link ID');
assert.deepEqual(actual, expected, 'Directed dependencies do not match');
assert.equal(snapshot.board.complete, true);
const statusCounts = {};
for (const item of source.stories) {
  const status = byKey.get(mapping[item.reference].key).status;
  statusCounts[status] = (statusCounts[status] || 0) + 1;
}
assert.deepEqual(statusCounts, { Done: 9, 'To Do': 7, 'In Progress': 2 });
assert.deepEqual(review.actual_workflow_transitions, snapshot.review_transitions);
for (const assessment of review.requirements.filter(item => item.target !== 'To Do')) {
  const history = snapshot.review_transitions.filter(item => item.key === assessment.key);
  assert(history.some(item => item.from === 'To Do' && item.to === 'In Progress'));
  if (assessment.target === 'Done') assert(history.some(item => item.from === 'In Progress' && item.to === 'Done'));
}
assert.equal(review.epic_review.key, mapping['PPI-E01'].key);
for (const child of source.stories.filter(item => item.parent === 1)) assert.equal(byKey.get(mapping[child.reference].key).status, 'Done');
assert.deepEqual([...snapshot.board.issue_keys].sort(), [...byKey.keys()].sort());
assert.deepEqual(snapshot.board.columns, ['To Do', 'In Progress', 'Done']);
assert.equal(snapshot.workflow_example.key, mapping['PPI-R17'].key);
assert.equal(snapshot.workflow_example.from, 'To Do');
assert.equal(snapshot.workflow_example.to, 'In Progress');
assert.equal(snapshot.technical_acceptance.key, mapping['PPI-R17'].key);
assert.equal(snapshot.technical_acceptance.from, 'In Progress');
assert.equal(snapshot.technical_acceptance.to, 'Done');
assert(byKey.get(mapping['PPI-R17'].key).description.includes('Native Jira acceptance completed'));
const nativeText = await readFile(new URL('../evidence/jira/native-validation.json', directory), 'utf8');
const native = JSON.parse(nativeText);
assert.equal(native.status, 'PASS');
assert.equal(native.project_key, snapshot.project_key);
assert.equal(native.board_id, snapshot.board_id);
assert.equal(native.checks.length, 6);
assert(native.checks.every(check => check.status === 'PASS'));
assert.equal(native.screenshots.length, 5);
assert.equal(native.capture_distribution.policy, 'private-review-package');
assert.equal(native.capture_distribution.public_capture_bytes, false);
for (const screenshot of native.screenshots) await validatePrivateCapture(screenshot);
const hash = text => createHash('sha256').update(text).digest('hex');
const report = {
  schema_version: 1,
  status: 'PASS',
  observed_date: snapshot.observed_date,
  timezone: snapshot.timezone,
  verification_scope: 'Captured live Jira API response against the prepared requirements; this command is offline and does not refresh Jira.',
  creation_method: 'Atlassian connector createJiraIssue; no CSV import executed',
  project_key: snapshot.project_key,
  board_id: snapshot.board_id,
  source_sha256: hash(sourceText),
  snapshot_sha256: hash(snapshotText),
  native_evidence_sha256: hash(nativeText),
  requirement_review_sha256: hash(reviewText),
  requirement_status_counts: statusCounts,
  counts: { epics: 4, requirement_tasks: 18, parent_relationships: 18, acceptance_criteria: criteria, directed_dependency_links: actual.length, board_items: 22 },
  checks: ['complete query result', 'unique real keys and portfolio references', 'summaries and work types', 'priorities and labels', 'all epic parents', 'user stories and every acceptance criterion', 'requirement/UAT and artifact references', 'exact directed Blocks dependency set', 'board API membership and column configuration', 'real To Do to In Progress review example', 'technical acceptance transition to Done', 'native review record and private capture manifest; hashes checked only for locally available captures', 'per-requirement review evidence and open-gate reasons', 'strict Done prerequisites and actual status transitions'],
  independent_live_read_review: { date: '2026-12-09', status: 'PASS', discrepancies: 0, scope: 'Separate scoped issue search and board API query confirmed all 22 records, 18 parents, 54 criteria and 33 directed links.' },
  workflow_example: snapshot.workflow_example,
  technical_acceptance: snapshot.technical_acceptance,
  requirement_review: snapshot.requirement_review,
  native_rendered_jira_inspection: native.status,
  native_evidence: snapshot.technical_acceptance.evidence,
  public_repository: {
    ...repository,
    offline_check: 'All captured links match the expected public repository and existing local files. This command does not request GitHub URLs or re-establish remote publication.'
  },
  capture_distribution: {
    policy: 'private-review-package',
    public_capture_bytes: false,
    declared_captures: native.screenshots.length + review.screenshots.length,
    manifest_status: 'PASS',
    byte_verification: 'Only locally available private captures are hash-checked; omitted bytes cannot be verified from the public checkout.'
  },
  business_user_acceptance: 'NOT_RUN',
  public_jira_access_changed: false,
  limitations: ['This offline command checks saved evidence; it does not repeat browser interaction.', 'Native screenshot bytes are retained privately and are not distributed. Their public hash metadata does not prove omitted image contents.', 'Native rendering was inspected on representative views; full field coverage is provided by API verification.', 'Snapshot is a dated record; Jira can change after collection.', 'Acceptance queue status does not reconstruct development history.', 'Jira technical acceptance does not establish business-user acceptance or other applications passing.']
};
await writeFile(new URL('live-verification.json', directory), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, local_private_capture_files_hash_checked: privateCaptureFilesChecked }, null, 2));
