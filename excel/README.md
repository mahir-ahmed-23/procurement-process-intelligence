# Excel analysis workbook

[Workbook](Procurement_Analysis_Workbook.xlsx) · [Scenario guide](../docs/EXCEL_USER_GUIDE.md) · [Validation records](../evidence/excel/README.md)

## Verify the saved workbook

Run from the repository root with Node.js 22+ and Python 3.

```sh
npm run check:excel-data
npm run check:excel
```

The first check rebuilds the expected extracts in memory from [case metrics](../data/processed/case_metrics.csv). The second reads the saved workbook and compares the case index, Sales cases and scenario rows. It also checks tables, charts, input validation, frozen headers, fonts, calculation settings and the source hyperlink.

| File | Contents |
| --- | --- |
| [case_index.csv](data/case_index.csv) | 15,182 purchase-order items in scope |
| [sales_eligible.csv](data/sales_eligible.csv) | All 1,551 eligible Sales items |
| [controls.json](data/controls.json) | Independent totals and input checksum |

## Refresh

`npm run excel:prepare` rewrites the extracts. The workbook uses fixed historical ranges. If the source population changes, update the ranges, controls and test expectations together.

The [builder](build-workbook.mjs) requires the `@oai/artifact-tool` runtime. Opening the workbook and running the checks above do not require it. In a directory where the runtime resolves, run the builder with two absolute paths for the repository and output directory.

Apply the runtime formatter with `--font Arial --middle`. Use Overview as the print output, Scenario, Case index and Sales data as inputs, and Checks and START.HERE as support sheets. Finish the package from the repository root.

```sh
python3 excel/finalize-xlsx.py PATH_TO_WORKBOOK
python3 excel/validate-workbook.py PATH_TO_WORKBOOK
```

The finaliser sets the project theme name and adds the DOI hyperlink. The [recalculation test](check-reopened.mjs) takes the workbook and an output JSON path. It checks the Sales median at 0%, 10%, 50% and a blank rate.
