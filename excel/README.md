# Excel analysis workbook

Open [Procurement_Analysis_Workbook.xlsx](Procurement_Analysis_Workbook.xlsx) in Excel for the web or a compatible desktop Excel version. The workbook contains ordinary formulas, two native Excel Tables and two native charts. No macros, add-ins, paid connector or external data connection is required to review the saved analysis.

The [user guide](../docs/EXCEL_USER_GUIDE.md) explains the six worksheets, inputs, interpretation and manual acceptance steps.

## Data contract

- `CaseIndex`: every one of the 15,182 scoped purchase-order-item cases, with five fields retained for coverage and event-count reconciliation.
- `SalesCases`: all 1,551 eligible Sales cases, with identifiers and four recorded durations. This is a complete filtered cohort, not a sample.
- Scenario: Sales only, all 1,551 eligible cases. Apply a 0–50% assumed reduction to one of three intervals **for each case**, then calculate the median of revised totals.
- Frozen historical input: `data/processed/case_metrics.csv`. Exact input digest and extract controls are recorded in [data/controls.json](data/controls.json).

The data is derived from the public BPI Challenge 2019 log by Boudewijn van Dongen, licensed CC BY 4.0. [Source and measurement documentation](../docs/DATA_SOURCE.md) explains the scope, attribution and limits. Original company and vendor identifiers are anonymised. No business benefit or monetary saving is claimed.

## Reproduce the extracts and check the saved workbook

From the repository root, using Node.js and Python 3:

```sh
node excel/prepare-data.mjs
node excel/prepare-data.mjs --check
python3 excel/validate-workbook.py
```

The first command writes the two CSV extracts and controls. The `--check` command only compares those files with the current canonical case-metrics source. The Python check reads the saved XLSX directly using the standard library. It reconciles every supplied case and Sales row, tests saved scenario results, and checks Tables, charts, validation, panes, calculation settings and the source hyperlink. It also guards against excessive formatting of empty cells and unavailable fonts.

Those checks do not execute Excel for the web. They cannot establish native browser rendering, editing or refresh behaviour.

## Workbook authoring and refresh

[build-workbook.mjs](build-workbook.mjs) records how the XLSX was authored with `@oai/artifact-tool`. This builder needs that authoring runtime; it is **not** an ordinary dependency-free Node command. Opening, editing and reviewing the delivered XLSX do not require the authoring runtime.

Where the runtime is available, copy the builder into a temporary directory whose `node_modules` resolves `@oai/artifact-tool`, then run it with two absolute arguments: the repository root and an output directory. After export, apply the spreadsheet runtime's saved-workbook font/calculation formatter with `--font Arial --middle`, assigning Overview as a print output, Scenario/Case index/Sales data as print inputs, and Checks/START.HERE as print support sheets. Then run:

```sh
python3 excel/finalize-xlsx.py /absolute/path/to/Procurement_Analysis_Workbook.xlsx
python3 excel/validate-workbook.py /absolute/path/to/Procurement_Analysis_Workbook.xlsx
```

`finalize-xlsx.py` adds the fixed DOI hyperlink relationship in OOXML schema order. It does not generate cell data or calculate formulas. The workbook uses the authoring workflow's calculation defaults: automatic except data tables, with iteration enabled at 100 iterations and 0.001 tolerance. No formula is circular and the analysis does not rely on iteration.

Arial is used throughout because native Excel for the web reported Helvetica Neue as missing. Detail headers remain frozen, but columns do not: a frozen column boundary clips long titles and explanatory text in Excel web. Formatting is bounded to the two data tables and the populated summary/control areas.

For an Excel-only learning exercise, inspect or edit the existing historical workbook rather than silently appending records. The current ranges and source controls are bounded to this historical release. A changed source population requires the extract preparation, analytical ranges and validation expectations to be reviewed together.

## Validation status

- Formula calculations and three interval choices at 0%, 10% and 50%: tested in the authoring engine.
- Blank, text, negative and above-limit reductions; invalid interval: tested. Hypothetical results become unavailable while historical values remain available.
- XLSX re-import and recalculation: tested in the authoring engine, including 0%, 10%, 50% and blank reduction.
- Saved package/source reconciliation: automated standard-library check.
- Six worksheet opening views: rendered and visually reviewed in the authoring engine.
- Native Excel for the web: opening, scenario recalculation, chart rendering, Sales filtering, nine reconciliation results and save/reopen checked on 9 December 2026. Exact tested revisions and remaining limits are in the [native record](../evidence/excel/native-web-validation.json).
- Native PivotTable: **not included**. The authoring runtime documents unreliable PivotTable export. Formula summaries and genuine Excel Tables are provided, plus an optional native PivotTable exercise in the guide.

Evidence is in [evidence/excel](../evidence/excel/README.md). PNG previews are authoring-engine renders; the separately labelled JPEGs are genuine Excel for the web screenshots.
