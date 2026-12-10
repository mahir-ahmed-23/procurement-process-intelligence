# Excel validation evidence

The workbook uses public BPI Challenge 2019 data. Its formulas are tested against independent JavaScript calculations and its saved contents are reconciled against the bounded CSV extracts.

- `validation.json`: authoring-engine scenario checks, including zero, 10%, 50%, invalid inputs and independent historical values.
- `reopened-validation.json`: XLSX import and recalculation checks in artifact-tool. This is not native Excel validation.
- `package-validation.json`: standard-library ZIP/XML verification and complete extract comparison.
- `style-check.json`: saved typography, title, gutter, header and print-setting checks.
- `formula-check.txt`: saved formula-policy and direct-link checks.
- `native-layout-fixes.json`: exact saved-cell comparison before and after the font, frozen-pane, chart-position and excess-formatting corrections. All populated values and formulas are unchanged; empty formatted cells fell from 86,152 to 949. This package count is distinct from Excel's own performance-check estimate.
- `guide-title-check.json`: exact comparison from the native-tested layout revision to the final workbook. Only START.HERE!B2 changed to “Workbook guide”; the other 94,815 populated cells, formulas and cached values are unchanged.
- `native-web-validation.json`: observed Excel for the web results, tested hashes, revision scope and remaining limitations.
- Capture metadata in `native-web-validation.json`: filenames and SHA-256 hashes of the approved genuine native captures distributed in this folder.
- `Overview.png` and `Scenario.png`: authoring-engine renders of the saved design. They are not native Excel screenshots.

All six worksheet opening views were visually reviewed during authoring. The two public PNG previews were rendered by the authoring engine; they are not native Excel screenshots. Native capture metadata records both the final workbook views and the preceding layout revision's Sales filter check.

| Native Excel capture | Observed result |
| --- | --- |
| [Overview](excel-overview.jpg) | Final workbook coverage and interval measures render in Excel for the web. |
| [Scenario](excel-scenario.jpg) | Final workbook renders the historical and hypothetical scenario comparison. |
| [Reconciliation checks](excel-checks-final.jpg) | All nine checks show Match in the final workbook. |
| [Sales filter](excel-filter.jpg) | Layout revision's native CaseIndex filter reports 2,610 of 15,182 records. |

The published JPEGs retain their original reviewed bytes. Their manifests record the tested revision and exact SHA-256 hashes; `npm run check:jira` also requires and verifies all ten approved Excel and Jira capture files.

**Executed in Excel for the web:** opening, formula recalculation, chart rendering, source-table filtering, reconciliation and save/reopen. Native inspection identified missing fonts, clipped titles and excessive formatting; those defects were corrected and the affected views retested. The final workbook's guide title and 50%/10% recalculation were checked again after its title-only edit.

**Not executed:** PivotTable creation/refresh, chart editing, DOI destination opening from Excel, or native desktop Excel. A native PivotTable is not included in the delivered workbook. Automated reports may retain `nativeExcelWeb: NOT_RUN` because those scripts do not operate Excel; the separate native record supplies the observed application evidence.
