# Synthetic pipeline boundary cases

These are invented test inputs, not historical observations. They must never be mixed into the real dataset, analytical exports or dashboard.

The file preserves the original 22-column source layout. It covers two distinct items on one order; valid intervals; quoted text; missing and repeated milestones; change, reversal and additional financial events; reversed chronology; timestamp ties; malformed dates, impossible dates and blank timestamps; date-window exceptions; and overlapping conditions that test primary-reason precedence.

Expected outcomes are explicitly specified in `build-fixtures.mjs`; the production transformation does not calculate those expectations. Recreate the 17-case, 73-event fixture with:

```sh
node tests/fixtures/build-fixtures.mjs
```

Use the [SQL native test instructions](../../sql/README.md) to run the fixture in its own schema and output directory. The general fixture validator expects an isolated directory containing `data/processed/` and can be invoked as follows:

```sh
node tests/validate-fixtures.mjs /absolute/path/to/isolated/project
```

Do not run the historical-data release validator on synthetic outputs. Its population checks deliberately require the pinned original dataset.
