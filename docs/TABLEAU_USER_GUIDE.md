# Explore the purchasing dashboard

[Open Tableau Public](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview)

## Compare spend areas

In **01 Purchasing overview**, set **Scope** to **Sales**. Of 2,610 items, 1,551 meet the [eligibility rules](ba/MEASUREMENT_CONTRACT.md). Select **All spend areas** to reset the first three tabs.

In **02 Interval analysis**, read the three Sales medians in order. The 2.86 days to receipt, 29.03 days to invoice and 17.86 days to clearance describe different distributions. Adding them will not give the 55.44-day median cycle.

## Test a scenario

In **03 What-if analysis**, choose **Goods receipt to invoice** under **Scenario Interval**. Change **Reduction** in five-point steps from 0% to 50%.

| Scope | Original median | Median at 10% | Mean assumed reduction per item |
| --- | ---: | ---: | ---: |
| Sales | 55.44 days | 51.91 days | 3.07 days |
| All spend areas | 76.08 days | 72.34 days | 2.85 days |

Real Estate has no eligible items, so its median is unavailable.

## Inspect individual items

In **04 Item history**, enter an exact **Selected item ID** and press **Enter**. This lookup ignores spend-area filters. Unmatched IDs clear both panels.

| Item ID | What to check |
| --- | --- |
| `2000000106_00001` | [A complete Sales cycle](LEARNING_GUIDE.md) across 20 events |
| `4507000252_00130` | Two receipts and no clearance |
| `4507001319_00001` | A recorded zero-day interval between creation and receipt |

Tied events appear in event-key order. The log cannot establish their actual sequence.

[Excel comparison](EXCEL_USER_GUIDE.md) · [Web checks](TABLEAU_ACCEPTANCE.md) · [Data and desktop package](../tableau/README.md)
