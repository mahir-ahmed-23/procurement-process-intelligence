# Check the Sales scenario in Excel

[Download the workbook](../excel/Procurement_Analysis_Workbook.xlsx) and open **Scenario**. Set **D5** to **Receipt to invoice**. Change **D6** to compare these assumptions.

| D6 reduction | D11 median cycle | D13 mean reduction per item |
| ---: | ---: | ---: |
| 0% | 55.44 days | 0.00 days |
| 10% | 51.91 days | 3.07 days |
| 50% | 37.68 days | 15.36 days |

Rows 26–1576 adjust each eligible Sales item's cycle before computing the median. **Overview** shows the result alongside historical values.

**Case index** contains 15,182 items. Filtering the `CaseIndex` table to Sales shows 2,610. Filtering leaves the scenario unchanged because it uses all 1,551 eligible items in the `SalesCases` table on **Sales data**.

Confirm that all nine results on **Checks** show **Match**. Restore **D6** to 10% for the [Tableau comparison](TABLEAU_USER_GUIDE.md).

[Workbook validation](../evidence/excel/README.md) · [Refresh the extracts](../excel/README.md)
