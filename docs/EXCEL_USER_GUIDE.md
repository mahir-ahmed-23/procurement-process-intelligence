# Excel workbook guide

The [workbook](../excel/Procurement_Analysis_Workbook.xlsx) supports a procurement case review. It demonstrates coverage analysis, source reconciliation and an editable assumption about recorded time. It uses public, anonymised historical data.

## Worksheets

| Worksheet | Purpose |
| --- | --- |
| Overview | Shows the selected category's coverage, all spend areas, Sales interval medians and the active Sales scenario. |
| Scenario | Holds the two editable controls and the calculation for every eligible Sales case. |
| Case index | Contains all 15,182 scoped items in the `CaseIndex` Excel Table and independent extract controls. |
| Sales data | Contains all 1,551 eligible Sales items in the `SalesCases` Excel Table. |
| Checks | Compares workbook results with extract controls. These checks do not drive the analysis. |
| START.HERE | Gives concise use and refresh instructions inside the workbook. |

The source category is `3-way match, invoice after GR`. A row represents a purchase-order item, not necessarily a whole order or one invoice. Only 5,984 scoped items meet the strict simple-flow definition. See the [measurement contract](ba/MEASUREMENT_CONTRACT.md).

## Try the scenario

1. Open **Scenario**. Change **D5** to one of the three intervals.
2. Set **D6** to an assumed reduction between **0% and 50%**. The initial example is 10% of receipt-to-invoice time.
3. Read **D11** for the median revised total and **D13** for the mean assumed reduction per case. The corresponding Overview figures should change too.
4. Inspect rows **26–1576**. Each row starts with that item's historical total, selects the relevant interval, calculates `interval × reduction`, then subtracts it from the historical total.
5. Try **0%**. Historical and hypothetical median total should both equal **55.44 days** after display rounding.
6. Restore **Receipt to invoice** and **10%**. The hypothetical median should be **51.91 days**, with **3.07 days** mean assumed reduction.

The scenario always includes every eligible Sales case. Filtering either source Table is a viewing operation and does not redefine the scenario cohort. To analyse a different spend area, use the Tableau scenario or deliberately rebuild and relabel the Excel extract.

To filter a source Table in Excel for the web, select a cell in it and choose **Home → Sort & Filter → Create Filter** if the header arrows are not visible. Open the **Spend area** filter on Case index and select **Sales**: Excel should report **2,610 of 15,182 records found**. Clear the filter after review.

A blank or invalid rate should produce an input message and unavailable hypothetical results. A real zero is valid. Historical figures remain available. The result is a sensitivity exercise, not a forecast, causal estimate, agreed target or achieved reduction. Recorded calendar time cannot be converted into labour savings.

## Understand the business recommendation

Sales has 1,551 eligible items out of 2,610 scoped items, or **59.43% coverage**. Its median receipt-to-invoice interval is **29.03 recorded days**. Logistics has a longer interval among eligible cases, but its coverage is only **3.89%**. This supports investigating Sales cases first while examining Logistics complexity separately.

All eligible Sales cases belong to one anonymised company. Review payment terms, posting conventions, typical and long-interval cases, and excluded cases before designing a pilot. No stakeholder approval or implemented improvement is claimed. The [management brief](ba/MANAGEMENT_BRIEF.md) contains the full reasoning.

## Optional native PivotTable exercise

The saved workbook contains native Excel Tables and formula summaries. It does **not** contain a saved PivotTable.

To practise in Excel for the web:

1. Select a cell in the **Case index** Table.
2. Choose **Insert → PivotTable**, using `CaseIndex` as the source, and place it on a new worksheet.
3. Put **Spend area** in Rows.
4. Put **Case ID** in Values and set its aggregation to **Count**.
5. Put **Eligible (1/0)** in Values and set its aggregation to **Sum**.
6. Compare the grand totals with **15,182** scoped items and **5,984** eligible items.
7. Compare the Sales row with **2,610** scoped items and **1,551** eligible items. Compute coverage as eligible divided by scoped count.
8. If the Table changes, refresh the PivotTable and repeat the reconciliation. Do not interpret a sum of the eligibility flag as event count.

PivotTable creation and refresh in your Excel session remain a manual exercise. The project does not count an unperformed exercise as validation.

Microsoft documents the native [Create a PivotTable](https://support.microsoft.com/en-us/excel/get-started/create-a-pivottable-to-analyze-worksheet-data) workflow, including Excel for the web. Use the ordinary PivotTable command for this exercise; Recommended PivotTables are a separate feature.

## Manual acceptance in Excel for the web

Use a copy of the saved workbook for these checks:

- Open without a repair prompt. Confirm six worksheets, two native Tables and two editable charts.
- Confirm the Overview shows 15,182 scoped cases, 5,984 eligible cases and 39.4% coverage.
- Change the scenario to 0%, 10% and 50% and confirm the summary and chart update. For receipt-to-invoice, expected medians are 55.438888889, 51.910277778 and 37.678819444 days.
- Clear D6, then enter 0%. Missing and zero should behave differently. Restore 10%.
- Confirm all **Checks** results read **Match**.
- Filter and scroll the Tables. Check identifiers remain text and field headers remain visible.
- Follow the DOI link on Case index and verify the source opens.
- Save, close and reopen the copy. Confirm controls, formulas and chart data remain correct.

Native Excel for the web checks were executed on 9 December 2026: six sheets opened without repair, scenario values recalculated, the Sales filter reconciled, all nine Checks results matched, and the saved copy reopened with the default scenario intact. The final title-only revision was also opened and its 50% and restored 10% scenarios recalculated. See the [native evidence](../evidence/excel/native-web-validation.json) for exact workbook hashes, observed values and private capture metadata. Native screenshot bytes are retained in the private review package and are not distributed in this repository.

The DOI hyperlink is verified structurally; opening its destination from Excel was not tested. PivotTable creation/refresh and native desktop Excel remain untested. The browser check used an existing institutional Microsoft account and does not establish behaviour on every free or desktop account.
