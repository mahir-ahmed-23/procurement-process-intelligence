# PostgreSQL boundary cases

The synthetic fixture follows the 22-column source layout. It covers multi-item orders, quoted fields, missing and repeated milestones, changes, reversals, additional financial events, date boundaries, timestamp ties and overlapping exclusions.

[build-fixtures.mjs](build-fixtures.mjs) defines the expected outcomes independently of the production SQL. To regenerate the 17 cases and 73 events, run `node tests/fixtures/build-fixtures.mjs`.

Run the fixture in an [isolated schema](../../sql/README.md). To check an isolated directory containing synthetic `data/processed/` outputs, run this check.

```sh
node tests/validate-fixtures.mjs PATH_TO_ISOLATED_PROJECT
```

Keep these records out of the historical exports. The release checks require the pinned public data.
