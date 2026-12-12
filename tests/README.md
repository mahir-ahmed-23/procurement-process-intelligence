# Verification

Run from the repository root with Node.js 22+, Python 3 and Java 17+.

```sh
npm test
npm run check:provenance
npm run check:release
npm run check:excel-data
npm run check:excel
npm run check:jira
npm run tableau:prepare
npm run check:tableau
npm run test:tableau
npm run check:links
```

The data preparation step restores the event CSV from the committed gzip file. It checks the archive, byte limits, hashes and destination before writing. The test and release commands run it automatically.

The release checks cover item uniqueness, event retention, eligibility, chronology, coverage, durations and web inputs. Separate checks cover the Excel package, Jira records and Tableau structure. The [validation records](../docs/RELEASE_VALIDATION.md) identify application checks.

## Original data

Use `curl` and the [pinned download](../docs/DATA_SOURCE.md) for independent checks against the original Windows-1252 CSV.

```sh
npm run data:download
npm run check:source
npm run check:reconciliation
```

The audit checks source identifiers, timestamps and case attributes. Reconciliation compares every scoped item and event with the original after checking its SHA-256.

## PostgreSQL

Follow the [database setup](../sql/README.md) before running `npm run test:sql`. The [synthetic fixture](fixtures/README.md) uses a separate schema. Its 17 cases and 73 events yield three eligible items and nine interval rows.

[Regression checks](../docs/REVIEW.md) · [SQL results](../evidence/sql/README.md)
