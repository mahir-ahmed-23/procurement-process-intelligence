# Tableau data and workbooks

The [public dashboard](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) and the [desktop workbook](Procurement_Process_Intelligence.twbx) use the same [PostgreSQL exports](../data/processed/run-summary.json) in two separate builds.

## Rebuild the web inputs

Run from the repository root with Node.js 22+.

```sh
npm run data:prepare
node tableau/scripts/prepare-public-summary.mjs
node tableau/scripts/prepare-public-history.mjs
npm run check:release
```

- `tableau/Data/purchasing_summary.csv` has 1,254 rows for 660 combinations of 20 scopes, three intervals and 11 reduction rates. Filter `scope`, `scenario_interval` and `reduction` to one value each. Use `MIN` or `ATTR` for repeated `scope_*` totals. Summing would inflate counts.
- `tableau/Data/item_history.csv` holds 319,233 events for 15,182 items. Event IDs have an `E` prefix to preserve text. Filter with `[Case Id] = TRIM([Selected item ID])`. Only the first event stores item-level fields, so the summary panel uses `MAX`. Sort all events by timestamp and event key.

Keep the files separate to avoid duplicating items. The [tests](../tests/tableau-public.test.mjs) compare regenerated files against the reviewed hashes. Publishing the visual layout is a separate step.

## Check the desktop package

The package targets Tableau Desktop Public Edition 2026.2+. Its [manifest](build-manifest.json) lists 18 worksheets, four dashboards and three embedded CSVs. The desktop workbook calculates scenarios per item.

Use Java 17+ for the validator.

```sh
npm run tableau:prepare
npm run check:tableau
npm run test:tableau
```

Preparation stages the CSVs for the [unpackaged workbook](Procurement_Process_Intelligence.twb). Running `npm run tableau:build` afterwards overwrites the generated desktop files. Save manual edits separately.

[Dashboard controls](../docs/TABLEAU_USER_GUIDE.md) · [Web and desktop checks](../docs/TABLEAU_ACCEPTANCE.md) · [Schema provenance](schema/PROVENANCE.md)
