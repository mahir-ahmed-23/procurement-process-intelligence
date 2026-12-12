# Review the procurement analysis

1. Read the [Sales recommendation](docs/ba/MANAGEMENT_BRIEF.md). The comparison shows why the area with the longest median may be a poor starting point.
2. Open [Tableau Public](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) and select **Sales**. In **04 Item history**, enter `2000000106_00001` to follow a [worked example](docs/LEARNING_GUIDE.md).
3. Open the [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx). Under **Scenario**, change **D6** from 10% to 0%. The median should return to 55.44 days.

## Verify the results

From the repository root, use Node.js 22 or newer and Python 3.

```sh
npm test
npm run check:provenance
npm run check:release
npm run check:excel
npm run check:jira
```

[Rebuild from source](sql/README.md) · [Measure definitions](docs/ba/MEASUREMENT_CONTRACT.md) · [Validation records](docs/RELEASE_VALIDATION.md)
