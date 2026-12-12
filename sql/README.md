# PostgreSQL pipeline

[Business queries](business_questions.sql) · [Output dictionary](../docs/DATA_DICTIONARY.md) · [Execution records](../evidence/sql/README.md)

## Setup

Use PostgreSQL 17+ with `psql` and `createdb`, Node.js 22+, `curl` and several GB of free space. The recorded Linux run used PostgreSQL 17.7. On Apple Silicon, choose an ARM-compatible [macOS build](https://www.postgresql.org/download/macosx/).

Start the server and create a dedicated local database once. Run these commands from the repository root.

```sh
createdb procurement_portfolio
npm run data:download
npm run pipeline
npm run test:sql
```

The runner defaults to `PGDATABASE=procurement_portfolio`. Set `PGHOST`, `PGPORT`, `PGUSER` or `PGPASSFILE` as needed. Use a [password file](https://www.postgresql.org/docs/current/libpq-pgpass.html) for authentication. If `psql` is outside your search path, set `PSQL_BIN` to its full path.

## Implementation

| Step | Purpose |
| --- | --- |
| [01_source.sql](01_source.sql) | Load Windows-1252 CSV, preserve text IDs and validate calendar timestamps. |
| [02_transform.sql](02_transform.sql) | Check item consistency, flag exceptions and derive case, interval and event records. |
| [03_analysis.sql](03_analysis.sql) | Compute coverage, percentiles, monthly cohorts and scenarios. |
| [04_assertions.sql](04_assertions.sql) | Check row counts, unique keys, durations and scenario boundaries. |

## Check the exports

The default run writes six UTF-8 files to `data/sql-output/`. Use them only after the manifest `run-summary.json` confirms a complete export and matching hashes. A failed SQL transaction rolls back the schema. A later filesystem failure may leave incomplete exports.

To compare fields by key against a separate baseline, run the comparison command.

```sh
node scripts/verify-sql-migration.mjs PATH_TO_BASELINE_CSV_DIRECTORY data/sql-output
```

Use `npm run pipeline -- --replace` for repeat runs. This rebuilds the marked `ppi_analytics` schema and replaces known output files. The runner rejects maintenance databases, unmarked schemas and external dependencies. Synthetic tests use `ppi_fixture` and temporary output directories.

Only after reviewing the results, use `npm run pipeline -- --replace --output data/processed` to replace the published data inputs.

For the committed release, `npm run data:prepare` restores the compressed event CSV and verifies both hashes. It leaves unexpected existing files untouched. Run `npm run check:provenance` to verify all six exports and the executed source files.
