# Tableau acceptance record

## Published web edition

[**Procurement Process Intelligence — BPI 2019**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) opened under Mahir Ahmed. The following checks used the published link.

| Tab | Observed result |
| --- | --- |
| 01 Purchasing overview | Sales showed 1,551 eligible items out of 2,610 and a 55.44-day median cycle. |
| 02 Interval analysis | Sales medians were 2.86 days from creation to goods receipt, 29.03 to invoice receipt and 17.86 to clearance. |
| 03 What-if analysis | Reducing the Sales goods-receipt-to-invoice interval by 0%, 10% and 50% gave median cycles of 55.44, 51.91 and 37.68 days. Across all areas, the default 10% scenario gave 72.34 days. At 50%, the three intervals in process order gave 69.17, 59.35 and 56.30 days. Real Estate displayed a message that no items qualified. |
| 04 Item history | `2000000106_00001` showed 20 events and 37.25 days. `4507000252_00130` had five events and no clearance. `4507001319_00001` had six events and a tied 0.00-day first interval. |

The published lookup also showed 18 events and two receipts for `2000000002_00001`. Scrolling through `4507027474_00010` exposed all 990 event keys, including four events outside the analysis window. Entering `NO_MATCH` cleared both panels. Restoring the original ID brought back 20 events.

On 11 December 2026, a signed-out browser opened the direct link, loaded all four tabs and switched between the 20-event and five-event examples. The [web validation record](../evidence/tableau-public-validation.json) lists the observed results. The separate data audit reconciled all 660 precomputed scenario combinations. See the [user guide](TABLEAU_USER_GUIDE.md) for examples and the [release record](RELEASE_VALIDATION.md) for test scope.

## Desktop package checklist

The following tests apply to the separate [desktop package](../tableau/Procurement_Process_Intelligence.twbx). Its [structural checks](../evidence/tableau-validation.json) cover XML syntax, references, layout bounds, CSV headers and embedded files. The desktop runtime checks remain unexecuted.

For a desktop review, use Tableau Desktop Public Edition 2026.2 or newer. Record the build, operating system, date, reviewer and observed results. Rows T15 and T16 concern a publication of this specific package.

| ID  | Check                                                              | Expected result                                                                                            | Runtime result |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------- |
| T01 | Open the `.twbx` on a clean machine                                | Three embedded data sources load without missing-file prompts; four dashboards appear                      | Not run        |
| T02 | Open all dashboards at 1200 px width                               | Titles, controls and chart labels are readable; no overlapping or clipped objects                          | Not run        |
| T03 | Compare overview totals to the independently checked PostgreSQL outputs | Scope count, eligible count and eligible share agree                                                       | Not run        |
| T04 | Compare the median cycle to the verification report                | Median is computed on eligible items only; units are calendar days                                         | Not run        |
| T05 | Select a spend area, then restore All spend areas                  | All overview and interval metrics use the same selected scope and reset correctly                          | Not run        |
| T06 | Hover a cycle-by-spend-area mark                                   | Tooltip includes the eligible item count as well as the median                                             | Not run        |
| T07 | Compare interval observation counts                                | Three interval counts match the selected eligible item count                                               | Not run        |
| T08 | Set scenario reduction to 0%                                       | Measured and scenario median cycles match exactly before display rounding                                  | Not run        |
| T09 | Test 10% and 50% on each of the three intervals                    | Result agrees with per-item scenario recomputation; values remain nonnegative                              | Not run        |
| T10 | Lookup the default eligible case                                   | Correct metadata and counts appear; stage bars reconcile to its measured cycle                             | Not run        |
| T11 | Lookup a real excluded case                                        | Exclusion status/counts appear; stage bars are absent, not zero-filled                                     | Not run        |
| T12 | Lookup an invalid ID                                               | No data mark is displayed; no other case's details remain visible                                          | Not run        |
| T13 | Change spend area while an item is selected                        | Item lookup remains unchanged, as labelled                                                                 | Not run        |
| T14 | Save locally, close, and reopen                                    | Data, parameter defaults and layout persist                                                                | Not run        |
| T15 | Publish and open while signed out                                  | Intended account and title are correct; four dashboards and controls work                                  | Not run        |
| T16 | Inspect the public download                                        | Only the public-source derivative tables are included                                                      | Not run        |
| T17 | Lookup a complex item in Recorded event history                    | Every event is present; count matches `event_count`; repeated milestones and financial events are retained | Not run        |
| T18 | Inspect a timestamp tie and an outside-window event                | Equal times remain equal; event ID is only a display tie-break; outside-window flag is visible             | Not run        |
| T19 | Inspect a long event history                                       | Rows remain readable and vertical scrolling works; the entire table is not compressed to fit its height    | Not run        |
