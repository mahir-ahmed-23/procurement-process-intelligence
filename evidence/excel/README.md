# Excel verification

The [current package check](package-validation.json) reconciles 15,182 scoped items, 1,551 Sales cases and 1,551 scenario rows. The [revision comparison](workbook-comparison.json) confirms that only the theme names and guidance in Checks B23:B24 changed after the web review. Formulas, cached results and source values are unchanged.

## Excel for the web

The [9 December 2026 record](native-web-validation.json) identifies the tested versions and screenshot hashes. The current revision passed file and recalculation checks. It has not been reopened in native Excel.

| Capture | Observation |
| --- | --- |
| [Overview](excel-overview.jpg) | Coverage and interval charts rendered. |
| [Scenario](excel-scenario.jpg) | Changing the reduction recalculated the cycle median. |
| [Checks](excel-checks-final.jpg) | All nine comparisons matched. |
| [Case index](excel-filter.jpg) | The Sales filter returned 2,610 of 15,182 records. |

The web review covered save and reopen. It excluded desktop Excel, chart editing, following the DOI and PivotTable refresh. The workbook contains no saved PivotTable.

## Automated checks

[Scenario calculations](validation.json) · [Reopened workbook](reopened-validation.json) · [Formula checks](formula-check.txt) · [Formatting](style-check.json) · [Layout fixes](native-layout-fixes.json) · [Guide title](guide-title-check.json)

The [Overview](Overview.png) and [Scenario](Scenario.png) PNGs are generated previews. The JPEGs above capture Excel for the web.
