# Independent checks

PostgreSQL creates the analytical tables. The Node.js checks independently verify the original-source reconciliation, file integrity and mathematical identities; they are not an alternative transformation pipeline. Use Node.js 22 or newer.

## Delivered artifacts

```sh
npm run data:prepare
npm test
npm run check:provenance
npm run check:release
npm run tableau:prepare
npm run check:tableau
npm run test:tableau
npm run check:links
```

The event-detail export is committed as `data/processed/event_detail.csv.gz`. `data:prepare` verifies the archive, restores the exact CSV bytes recorded in the native SQL manifest, and refuses to replace an unexpected existing file. The uncompressed file is ignored by Git. `npm test` and data-dependent npm checks also run this preparation automatically; a standalone script invocation requires the explicit preparation step first.

The CSV parser tests preserve quoted commas, escaped quotes, embedded line breaks and trailing empty values. Malformed quoting must fail. Data-preparation tests cover concurrent restoration, safe reuse, archive corruption, truncated gzip, byte limits, checksum mismatch, existing-file preservation and symbolic-link rejection. The release check validates the item grain, complete event retention, coverage, eligibility priority, chronology, missing values, denominators and interval calculations.

Tableau checks cover file structure, schema, references and packaged data. Three deliberate defects must be rejected. They do not test Tableau's rendering or calculation engine.

## Original-source reconciliation

```sh
npm run data:download
npm run check:source
npm run check:reconciliation
```

The audit checks every original event for case-attribute consistency, duplicate identifiers, timestamp syntax, ties and date-context exceptions. Reconciliation separately compares exported items and events to the pinned original and verifies its SHA-256 checksum first.

The source is Windows-1252; outputs are UTF-8. Identifier fields remain text. Timestamp differences use timezone-free recorded calendar values; the internal epoch encoding does not assert that the source dates are UTC.

## PostgreSQL execution and boundary cases

Use the [SQL setup and native tests](../sql/README.md). Historical and fixture pipelines use separate project-owned schemas. The [synthetic fixture](fixtures/README.md) contains explicit expected outcomes for missing, repeated, malformed and tied milestones, quoted fields and exclusion precedence. Synthetic inputs must never replace the historical tables.

The original 17-case fixture uses 73 events and produces three eligible cases and nine interval rows. Additional PostgreSQL tests may verify database constraints, unsupported scenario inputs and safe reruns; their recorded results are separate from these fixture expectations.

## Excel and Jira

The [Excel guide](../docs/EXCEL_USER_GUIDE.md) describes formula, reconciliation, sensitivity and native Excel for web checks. The [Jira guide](../jira/README.md) describes the backlog's local validation, captured live API verification and observed representative interface checks. Generated imports or files alone do not establish successful native application acceptance.

## Evidence

Current results are recorded under `evidence/` only for executed checks. The [release validation record](../docs/RELEASE_VALIDATION.md) identifies the tested runtime, unperformed application checks and publication state. Large row-level assertion totals are not counts of distinct test cases.
