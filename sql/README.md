# PostgreSQL analytical pipeline

SQL is the analytical implementation. Node.js verifies the source, invokes the
native `psql` client, and records execution evidence; it does not calculate the
historical measures. The workbook and dashboard consume the exported CSVs.

## Requirements

- PostgreSQL server and `psql` client, version 17 or newer. The recorded Linux
  verification used PostgreSQL 17.7. Install a current supported maintenance
  release rather than treating the verification version as a security pin.
- Node.js 22 or newer, with no project npm dependencies.
- A dedicated local database and enough disk space for the original 527 MB CSV,
  imported events, indexes, and database transaction logs. Allow several GB.

PostgreSQL is available for [macOS](https://www.postgresql.org/download/macosx/),
[Windows](https://www.postgresql.org/download/windows/), and
[Linux](https://www.postgresql.org/download/linux/). On an Apple Silicon Mac,
choose a compatible ARM build. PostgreSQL runs locally without a subscription.

## Run

Start the PostgreSQL server using the installer application's instructions.
Create this project's database once, using your installed database account:

```sh
createdb procurement_portfolio
```

The following commands run from the repository root on all three platforms:

```sh
node scripts/download-data.mjs
node scripts/run-pipeline.mjs
node tests/sql/run-tests.mjs
```

The default historical exports are in `data/sql-output/`. Inspect their passing
`run-summary.json` and the checks before replacing the shipped dashboard data.
To reproduce the canonical exports directly after review:

```sh
node scripts/run-pipeline.mjs --replace --output data/processed
```

Use `--replace` for later runs. It rebuilds only the project's marked schema,
`ppi_analytics`, and replaces only the known output filenames. The runner refuses
to replace an existing schema without its exact ownership marker. It refuses the
replacement if a view or another dependent object outside the project schema
would be removed by the cascading drop. It also refuses the
`postgres`, `template0`, and `template1` maintenance databases. A failed SQL
transaction restores the previous project schema.

`PGDATABASE` defaults to `procurement_portfolio`. Standard `PGHOST`, `PGPORT`,
`PGUSER`, and `PGPASSFILE` settings select a different connection. `PSQL_BIN` can
contain the full client executable path when it is not on `PATH`. Use your
[PostgreSQL password file](https://www.postgresql.org/docs/current/libpq-pgpass.html)
when authentication requires it. Do not put passwords in commands, the README,
or committed files. The runner never prints connection environment variables.
On Windows, set these environment variables in PowerShell with `$env:NAME`;
on macOS/Linux, use `export NAME=value`.

The default fixture command writes only to a temporary test directory and the
`ppi_fixture` database schema. Synthetic data cannot be exported into historical
`data/processed/`, `tableau/Data/`, or `excel/data/`, including resolved symlink
aliases. The test suite deliberately supplies bad data and checks rollback.

## Implementation map

| File | Responsibility |
| --- | --- |
| [01_source.sql](01_source.sql) | Text-preserving source table, identifier constraints, strict timestamp parser. |
| [02_transform.sql](02_transform.sql) | Whole-source case consistency, selected events, case aggregation, exclusion priority, stage and event views. |
| [03_analysis.sql](03_analysis.sql) | Coverage summaries, percentiles, event windows, monthly cohorts, per-case sensitivity calculations. |
| [04_assertions.sql](04_assertions.sql) | Executable grain, count, duration and scenario invariants. |
| [business_questions.sql](business_questions.sql) | Eight reviewer-facing questions using the analytical model. |

The source uses Windows-1252; exports use UTF-8. `COPY` handles CSV quoting and
escaped quotes. All source identifiers remain text. The source checksum and exact
22-column header are checked before the historical database is changed.

The timestamp parser rejects malformed syntax, impossible calendar dates, invalid
clock values and missing timestamps. It accepts four-digit civil years 0001–9999;
year 0000 is outside PostgreSQL's civil-date convention and is marked invalid.
The source has no year-0000 observations. The parser is marked `PARALLEL UNSAFE`
because its calendar-error handler uses a PostgreSQL subtransaction.

The [measurement contract](../docs/ba/MEASUREMENT_CONTRACT.md) defines the cohort.
All 15,182 scoped items remain visible; only 5,984 enter the duration baseline.
Invalid/incomplete/complex cases keep null durations, not artificial zeroes.
Timestamp ties remain visible, and invalid timestamps do not create false ties.

## Output and evidence

The three detailed exports preserve the documented schema:
`case_metrics.csv`, `stage_metrics.csv`, and `event_detail.csv`.

The repository stores the large historical event export as `data/processed/event_detail.csv.gz`. Run `npm run data:prepare` after cloning to restore `event_detail.csv`. Preparation verifies the compressed archive and the exact expanded bytes against `run-summary.json`; the native SQL execution hashes are unchanged. A valid existing CSV is reused, while an unexpected existing file is left untouched and reported as an error. The pipeline itself continues to export ordinary CSV files.
Three small additional exports support review:
`spend_area_summary.csv`, `cohort_summary.csv`, and
`monthly_creation_summary.csv`.

The runner publishes `run-summary.json` only after all CSV writes succeed. It
records the source hash, implementation hashes, row counts, PostgreSQL version,
and each output hash. A current execution report is saved in
[evidence/sql](../evidence/sql/README.md). A failed rerun records its failure and
phase rather than leaving an unqualified success report. A filesystem failure
after database commit can interrupt CSV publication; consume exports only when
the complete manifest exists and its hashes match. Rebuild to recover.

The [native integration tests](../tests/sql/run-tests.mjs) exercise the existing
17 synthetic cases, SQL boundary conditions, invalid scenario assumptions,
transactional rollback and ownership protections. Independent source
reconciliation provides a separate implementation of the expected measures.

The migration comparator is available as:

```sh
node scripts/verify-sql-migration.mjs PATH_TO_BASELINE_CSV_DIRECTORY data/sql-output
```

It compares logical keys and all field values, not cosmetic CSV quoting or row
order. It requires a genuinely separate baseline snapshot; comparing an export
with itself is refused.
