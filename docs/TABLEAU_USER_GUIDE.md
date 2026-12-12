# Explore the purchasing analysis in Tableau

[**Open Procurement Process Intelligence — BPI 2019**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) by Mahir Ahmed.

The live Tableau Public workbook and the [desktop package](../tableau/Procurement_Process_Intelligence.twbx) are separate builds from the same PostgreSQL outputs. Use the published tabs for browser review. The desktop file has structural checks only.

## 01 Purchasing overview

Use **Scope** to select a spend area. The overview, intervals and scenario share this selection. Restore **All spend areas** to see the full sample.

One case is a purchase-order item. The original public log covers 251,734 items and 1,595,923 events. The analysis focuses on 15,182 items classified as `3-way match, invoice after GR`.

Only 5,984 items (39.42%) meet the baseline rules. Each has a single, ordered set of creation, goods receipt, invoice receipt and clearing milestones, with no disqualifying changes, reversals or timing issues. Their median recorded cycle is 76.08 calendar days. The remaining 9,198 items stay in the coverage counts. The [measurement contract](ba/MEASUREMENT_CONTRACT.md) explains how to assign a primary reason when exclusions overlap.

| Scope | Eligible / scoped | Coverage | Median cycle | Median goods receipt to invoice |
| --- | ---: | ---: | ---: | ---: |
| All spend areas | 5,984 / 15,182 | 39.42% | 76.08 days | 21.86 days |
| Sales | 1,551 / 2,610 | 59.43% | 55.44 days | 29.03 days |
| Logistics | 179 / 4,602 | 3.89% | 80.43 days | 42.54 days |
| Packaging | 2,694 / 4,332 | 62.19% | 83.93 days | 20.82 days |

A longer median can reflect a narrow subset. Compare Sales with Logistics to see why coverage affects the [recommendation](ba/MANAGEMENT_BRIEF.md). Real Estate and Titanium Dioxides have no qualifying items. An unavailable median for either area conveys a lack of eligible observations.

## 02 Interval analysis

Compare the three medians by spend area on a shared scale from 0 to 65 days. Across all eligible items, the median is **8.09 days** from purchase-order creation to goods receipt, **21.86 days** from goods receipt to invoice receipt and **28.48 days** from invoice receipt to clearance. Each interval uses the same eligible items. The individual medians need not add up to the median total.

## 03 What-if analysis

Choose **Scenario Interval** and **Reduction**. The reduction ranges from **00%** to **50%** in steps of five percentage points. Blue shows the recorded cycle and teal shows the hypothetical cycle.

The default applies a **10%** reduction to **Goods receipt to invoice**. With **All spend areas** selected, the median moves from **76.08 to 72.34 days**. The mean assumed reduction is **2.85 days per item**.

The calculation adjusts one interval for each eligible item and holds the other intervals constant.

```text
scenario cycle = recorded cycle − selected interval × assumed reduction
```

The summary script takes the median after adjusting each item. The timestamps have no time zone. These calendar intervals cannot establish effort, cost or avoidable delay.

For **Sales**, choose **Goods receipt to invoice**. The following median cycles were checked on the published dashboard. The [Excel scenario](EXCEL_USER_GUIDE.md) provides a separate formula-based check.

| Assumed reduction | Median cycle under the assumption | Mean reduction per item |
| --- | ---: | ---: |
| 0% | 55.44 days | 0.00 days |
| 10% | 51.91 days | 3.07 days |
| 50% | 37.68 days | 15.36 days |

A reduction of 10% applies to the selected interval alone. The median cycle falls by 3.53 days after display rounding. The 3.07-day mean describes the average change across individual items. A pilot would have to establish feasibility and actual outcomes.

## 04 Item history

Enter an item ID in **Selected item ID** and press **Enter**. The lookup removes leading and trailing spaces and then requires an exact match. It reads the separate `item_history` table, so the spend-area selection on the first three tabs has no effect here.

| Item ID | What to look for |
| --- | --- |
| `2000000106_00001` | An eligible Sales item with 20 events and a 37.25-day recorded cycle. |
| `4507000252_00130` | Five events, two receipts and no recorded clearance. The cycle is excluded. |
| `2000000002_00001` | 18 events with two goods receipts. A repeated milestone excludes this item. |
| `4507001319_00001` | Six events. Creation and goods receipt share a timestamp, giving a 0.00-day first interval. |
| `4507027474_00010` | A long history of 990 events, including four outside the analysis window. |

An unknown ID clears both panels. Check the ID and press **Enter** again. Compare each result with the [case table](../data/processed/case_metrics.csv). A missing clearance cannot establish whether payment occurred. Events with equal times are grouped together. The event key keeps individual records distinct and provides a stable display order. It cannot establish the sequence of events within a tie.

## Regenerate the web data

From the repository root, with Node.js 22 or later, run the following commands.

```sh
npm run data:prepare
node tableau/scripts/prepare-public-summary.mjs
node tableau/scripts/prepare-public-history.mjs
```

Both scripts verify the [PostgreSQL export checksums](../data/processed/run-summary.json). To compare the regenerated files with the reviewed Tableau inputs, run `npm run check:release`. The [web data tests](../tests/tableau-public.test.mjs) regenerate the files in a temporary directory and check their hashes. Publishing the visual layout is a separate step.

### Comparisons and scenarios

[prepare-public-summary.mjs](../tableau/scripts/prepare-public-summary.mjs) writes `tableau/Data/purchasing_summary.csv`. It precomputes **660 combinations** from 20 scopes (all areas plus 19 individual areas), three intervals and 11 reduction rates from 0% to 50% in five-point increments. The data audit reconciled all 660 combinations independently. The [release record](RELEASE_VALIDATION.md) documents which views and interactions were checked in Tableau.

The file contains **1,254 rows**. For each interval and rate, the all-area scope includes one row per spend area, while each individual scope includes one row. For a single selection, filter `scope`, `scenario_interval` and `reduction` to one value each. Display a single `scope_*` figure using `MIN` or `ATTR`. Summing repeated scope totals would inflate them. Use the area fields for individual bars and retain the eligible count with each comparison.

### Item history

[prepare-public-history.mjs](../tableau/scripts/prepare-public-history.mjs) writes `tableau/Data/item_history.csv` with **319,233 events for 15,182 items**. It retains every event and prefixes identifiers with `E` to preserve them as text. The time label keeps the recorded clock time and adds a separator for display.

The published filter uses `[Case Id] = TRIM([Selected item ID])`. Only the first event carries the item summary, milestones and intervals. The evidence panel uses `MAX` on each of these text fields for the selected item to retrieve that single populated value. Keep all rows for the event table. Order by recorded time and then event key. The activity text identifies records outside the 2018–2019 analysis window. Keep the comparison and event files separate to avoid multiplying counts.

## Inspect the desktop package

The [packaged workbook](../tableau/Procurement_Process_Intelligence.twbx) includes three embedded CSV sources. Its [build manifest](../tableau/build-manifest.json) lists four dashboard definitions and 18 worksheets for Tableau 2026.2 or newer. The XML build defines controls and per-item calculations directly in Tableau. The browser edition uses the precomputed comparison data described above.

On an Apple Silicon Mac, check system support before installing [Tableau Desktop Public Edition](https://www.tableau.com/products/public/download). Open the packaged file and follow the [desktop acceptance checklist](TABLEAU_ACCEPTANCE.md). The [release record](RELEASE_VALIDATION.md) distinguishes package validation from checks of the live website.

To check the committed XML and embedded data from a fresh clone, use Node.js 22 or later and Java 17 or later.

```sh
npm run tableau:prepare
npm run check:tableau
npm run test:tableau
```

The preparation command stages the three PostgreSQL exports for the [unpackaged workbook](../tableau/Procurement_Process_Intelligence.twb). It leaves both committed files unchanged. To deliberately regenerate the XML and packaged workbook from the verified exports, use `npm run tableau:build` after preparing the data. This overwrites the generated desktop files. Keep any manual edits in a separate copy.

## References

- [Public source and licence](DATA_SOURCE.md)
- [Tableau Public publishing instructions](https://help.tableau.com/current/pro/desktop/en-us/publish_workbooks_tableaupublic.htm)
- [Tableau packaged workbooks](https://help.tableau.com/current/pro/desktop/en-us/save_savework_packagedworkbooks.htm)
- [Tableau workbook schemas and validation limits](https://github.com/tableau/tableau-document-schemas)
