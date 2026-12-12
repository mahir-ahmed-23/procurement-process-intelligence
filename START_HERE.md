# Start here

[**Open the Tableau Public dashboard**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) · [Read the management brief](docs/ba/MANAGEMENT_BRIEF.md)

## A five-minute walkthrough

1. Open **01 Purchasing overview**. Of 15,182 purchase-order items in scope, 5,984 meet the duration rules. The 76.08-day median cycle applies to this group.
2. On **02 Interval analysis**, compare [Sales and Logistics](data/processed/spend_area_summary.csv) on the same scale from 0 to 65 days. Logistics has a longer receipt-to-invoice interval, but just 179 of its 4,602 items qualify. Sales has 1,551 eligible items across 46 vendors.
3. On **03 What-if analysis**, select **Sales**, **Goods receipt to invoice** and **10% reduction**. Compare the blue recorded median of 55.44 days with the teal hypothetical median of 51.91 days. Select **00% reduction** to check that they agree.
4. On **04 Item history**, enter `2000000106_00001` in **Selected item ID** and press **Enter**. This Sales item has 20 events and a 37.25-day cycle. Try `4507000252_00130` to see why a missing clearance excludes an item from the cycle comparison.
5. Open the [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx). On **Scenario**, change cell **D6** between 0% and 10% with **Receipt to invoice** selected. The [Excel guide](docs/EXCEL_USER_GUIDE.md) explains the per-item formulas.
6. Follow a [Jira task](jira/LIVE_BACKLOG.md) through the [traceability matrix](docs/ba/REQUIREMENTS_TRACEABILITY.md) to its [acceptance test](docs/ba/UAT_PLAN.md). The repository includes screenshots and exports for reviewers without Jira access.

## Reproduce the analysis

The browser dashboard and project documents can be reviewed without installing developer tools. To work with the checked data locally, use Node.js 22 or later. From a fresh clone, run the following commands at the repository root.

```sh
npm run data:prepare
npm run check:provenance
node tableau/scripts/prepare-public-summary.mjs
node tableau/scripts/prepare-public-history.mjs
```

The first two commands restore the bundled event CSV and check the analytical files against the PostgreSQL execution record. The next two generate the Tableau Public inputs under `tableau/Data/`. The [Tableau guide](docs/TABLEAU_USER_GUIDE.md) explains how the summary and history files differ. These steps leave the live dashboard unchanged.

To start from the historical source instead, follow the [PostgreSQL setup](sql/README.md) in a dedicated database. The original download is about 37 MB compressed and 527 MB extracted. Keep the [source attribution](docs/DATA_SOURCE.md) with derived data.

## Optional desktop review

- **Tableau** — The [packaged workbook](tableau/Procurement_Process_Intelligence.twbx) is a separate build for Tableau Desktop Public Edition 2026.2 or newer. Its three source tables are embedded. Structural tests passed, while desktop rendering and interaction remain unverified. Java 17 or later is only needed to run the workbook validator.
- **Apple Silicon** — Consult the [Tableau download page](https://www.tableau.com/products/public/download) and [PostgreSQL macOS options](https://www.postgresql.org/download/macosx/) for the target macOS version. Hosted CI does not establish compatibility with a particular Mac.
- **Excel** — For the tested workflow, open a copy of the workbook in Excel for the web. The [validation record](docs/RELEASE_VALIDATION.md) describes the checks performed across the project.

For a deeper walkthrough, follow the [learning guide](docs/LEARNING_GUIDE.md).
