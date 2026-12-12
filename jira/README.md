# Jira backlog

[Stories and acceptance criteria](BACKLOG.md) · [Issue mapping](LIVE_BACKLOG.md) · [Board captures](../evidence/jira/README.md)

Four epics organise 18 tasks around measurement, dashboard inspection, process design and reproducibility. The [requirements matrix](../docs/ba/REQUIREMENTS_TRACEABILITY.md) connects each task to a business objective and an acceptance test.

On 9 December 2026, technical review recorded **9 Done, 2 In Progress and 7 To Do**. The [snapshot](live-snapshot.json) predates the [Tableau Public checks](../docs/TABLEAU_ACCEPTANCE.md). These statuses describe the review at that date.

The import template updates five items, including a worked Sales example. The [revision record](../evidence/jira/backlog-revision.json) preserves the original wording and both checksums. The verifier checks the current template, restores the original wording in memory and compares it with the API snapshot.

## Verify the records

Run with Node.js 22+ from the repository root.

```sh
node --test jira/import.test.mjs
npm run check:jira
```

The offline verifier checks source records, parent links, 54 criteria, 33 dependencies and screenshot hashes. It never queries a live account.

## Reuse the backlog

`node jira/build-import.mjs` generates [Markdown](BACKLOG.md) and [CSV](procurement-backlog.csv) from [backlog.json](backlog.json). The CSV starts all items in **To Do**. It omits assignees, history and live keys.

For a separate Jira project, [map the CSV fields](https://support.atlassian.com/jira-software-cloud/docs/prepare-a-csv-file-for-import/) including Work item ID, Parent and Work type. Use the numeric IDs only for import. Reconcile the 22 assigned keys before linking dependencies. Importing into KAN again would duplicate existing items.
