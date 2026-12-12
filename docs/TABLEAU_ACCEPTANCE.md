# Tableau verification

On 11 December 2026, a signed-out browser opened [the public dashboard](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview), loaded all four tabs and switched between the 20-event and five-event examples.

| Web view | Observed results |
| --- | --- |
| Purchasing overview | Sales had 1,551 eligible items out of 2,610 and a 55.44-day median cycle. |
| Interval analysis | Sales medians were 2.86, 29.03 and 17.86 days in process order. |
| What-if analysis | Reducing Sales receipt-to-invoice time by 0%, 10% and 50% produced cycle medians of 55.44, 51.91 and 37.68 days. Real Estate showed no eligible items. |
| Item history | Five examples covered a complete cycle, missing clearance, a repeated receipt, a tied timestamp and 990 events. An unmatched ID cleared both panels. |

The [web record](../evidence/tableau-public-validation.json) includes the source hashes and observed values. A separate data check reconciled all 660 scenario combinations.

## Desktop workbook

The [desktop package](../tableau/Procurement_Process_Intelligence.twbx) passed [639 structural checks](../evidence/tableau-validation.json). The [negative tests](../evidence/tableau-negative-validation.json) detected three deliberate defects.

Desktop rendering and controls remain unverified. [UAT-13](ba/UAT_PLAN.md) covers opening the package, resolving embedded data and inspecting every dashboard.
