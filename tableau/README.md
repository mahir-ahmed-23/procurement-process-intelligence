# Tableau analysis

[**Open Procurement Process Intelligence — BPI 2019**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) · [User guide](../docs/TABLEAU_USER_GUIDE.md) · [Validation record](../docs/RELEASE_VALIDATION.md)

## Tableau Public edition

The web workbook uses public BPI Challenge 2019 data derived from the [PostgreSQL outputs](../data/processed/run-summary.json). The [management brief](../docs/ba/MANAGEMENT_BRIEF.md) explains why Sales merits a case review even though Logistics has a longer median receipt-to-invoice interval.

Use **Scope** on the first three tabs to focus on one spend area or restore **All spend areas**. The fourth tab has an independent item lookup.

| Published tab | Review question |
| --- | --- |
| 01 Purchasing overview | How many items qualify for duration comparisons? |
| 02 Interval analysis | Which of the three stages takes longest in each spend area? |
| 03 What-if analysis | How would the median cycle change if one stage were shorter? |
| 04 Item history | Which recorded events explain why a particular item qualifies or falls outside the baseline? |

Try `2000000106_00001` in **Selected item ID** and press **Enter** to see 20 events for one eligible Sales item.

## Reproduce the web data

Run these commands from the repository root using Node.js 22 or later.

```sh
npm run data:prepare
node tableau/scripts/prepare-public-summary.mjs
node tableau/scripts/prepare-public-history.mjs
```

| Script | Generated under `tableau/Data/` | Purpose |
| --- | --- | --- |
| [Prepare comparisons](scripts/prepare-public-summary.mjs) | `purchasing_summary.csv` | Scope and area metrics for 660 combinations of scope, interval and assumed reduction. |
| [Prepare item history](scripts/prepare-public-history.mjs) | `item_history.csv` | One row per event, with summary fields on the first event for each item. |

These scripts verify source hashes, create local data files and leave the published layout unchanged. The [guide](../docs/TABLEAU_USER_GUIDE.md) covers aggregation rules and the difference between case and event counts.

## Separate desktop package

The [packaged workbook](Procurement_Process_Intelligence.twbx) contains the [XML definition](Procurement_Process_Intelligence.twb) and three embedded CSV tables. Its four dashboards and 18 worksheets target Tableau Desktop Public Edition 2026.2 or newer. The [structural checks](../evidence/tableau-validation.json) cover schema, field references, controls, layout bounds and packaged contents. Desktop rendering and interaction still require the [desktop acceptance checks](../docs/TABLEAU_ACCEPTANCE.md).

The [build script](scripts/build-workbook.mjs) creates the package from the PostgreSQL outputs. To inspect the loose XML workbook, run `npm run tableau:prepare` from the repository root to stage its data connections. The packaged file already contains its data. See the [build manifest](build-manifest.json) for exact source hashes and worksheet names.
