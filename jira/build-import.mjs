/** Generate the CSV import and its GitHub-readable equivalent; no Jira API calls. */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { csv, importRows, markdown, validateBacklog } from './lib.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const backlog = JSON.parse(await readFile(resolve(directory, 'backlog.json'), 'utf8'));
const counts = validateBacklog(backlog);
await writeFile(resolve(directory, 'procurement-backlog.csv'), csv(importRows(backlog)), 'utf8');
await writeFile(resolve(directory, 'BACKLOG.md'), markdown(backlog), 'utf8');
console.log(JSON.stringify({ status: 'GENERATED', ...counts, requirement_work_type: backlog.requirement_issue_type, live_jira_creation: 'NOT_COVERED_BY_THIS_CHECK' }));
