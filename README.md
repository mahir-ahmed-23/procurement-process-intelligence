# Procurement Process Intelligence & Improvement

[**Explore the live Tableau dashboard • No login required**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) · [Management brief](docs/ba/MANAGEMENT_BRIEF.md) · [SQL analysis](sql/README.md) · [Jira backlog](jira/README.md)

**Review Sales cases first.** Logistics has a longer median interval between goods receipt and invoice receipt, but only 3.89% of its items meet the comparison rules. Sales offers a stronger starting point for investigation, with 1,551 eligible items and 59.43% coverage.

This independent business and data analysis project uses PostgreSQL to reconstruct purchasing timelines, Excel to test a proposed change, Tableau Public to compare spend areas and Jira to trace requirements to acceptance tests.

## Why investigate Sales first?

The public BPI Challenge 2019 log contains **1,595,923 events across 251,734 purchase-order items**. Of the 15,182 items classified as *3-way match, invoice after goods receipt*, 5,984 (39.42%) meet the baseline rules. Their median time from creation to invoice clearance is **76.08 calendar days**.

| Spend area | Eligible / scoped items | Coverage | Median days from goods receipt to invoice receipt |
| --- | ---: | ---: | ---: |
| Logistics | 179 / 4,602 | 3.89% | 42.54 |
| **Sales** | **1,551 / 2,610** | **59.43%** | **29.03** |
| Packaging | 2,694 / 4,332 | 62.19% | 20.82 |

Sales combines a relatively long interval with a much larger sample than Logistics. Packaging has broader coverage and a shorter median. The [management brief](docs/ba/MANAGEMENT_BRIEF.md) recommends reviewing typical, long and excluded Sales cases with purchasing and accounts payable. All eligible Sales items come from one anonymised company. The next step is to check contract terms and posting practices before proposing a pilot.

## Review in five minutes

| Review goal | Open |
| --- | --- |
| Compare coverage and cycle times | [Tableau Public dashboard](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) · [Tableau guide](docs/TABLEAU_USER_GUIDE.md) |
| Trace a finding to the data | [SQL pipeline and business queries](sql/README.md) · [Spend-area results](data/processed/spend_area_summary.csv) |
| Test the Sales assumption | [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx) · [Excel guide](docs/EXCEL_USER_GUIDE.md) |
| Follow a requirement to its test | [Jira backlog and screenshots](jira/README.md) · [Requirements traceability](docs/ba/REQUIREMENTS_TRACEABILITY.md) |
| Review the proposed process | [Process diagrams](diagrams/README.md) · [Pilot design](docs/ba/PILOT_DESIGN.md) |
| Reproduce the work | [Start here](START_HERE.md) · [Learning guide](docs/LEARNING_GUIDE.md) · [Validation record](docs/RELEASE_VALIDATION.md) |

### Try the dashboard

Start on **01 Purchasing overview** to check coverage, then compare the three stages on **02 Interval analysis**. On **03 What-if analysis**, leave **Scope** at **All spend areas** and reduce **Goods receipt to invoice** by 10%. The median cycle shifts from **76.08 to 72.34 days**. The mean assumed reduction is **2.85 days per item**.

Switch **Scope** to **Sales**. The corresponding medians are **55.44 and 51.91 days**, with a mean reduction of **3.07 days per item**. The Excel workbook shows the calculation for each item.

On **04 Item history**, enter `2000000106_00001` in **Selected item ID** and press **Enter**. Compare its 20 events with `4507000252_00130`. The second item has no recorded clearance, so its history remains available while its cycle is excluded from the median.

![Excel for the web showing cohort coverage and the Sales scenario](evidence/excel/excel-overview.jpg)

[Excel verification](evidence/excel/README.md) covers the scenario, source counts and workbook checks. This sensitivity analysis estimates the effect of a hypothetical change. A pilot would need to establish whether the change is feasible.

## What the project demonstrates

| Area | Evidence |
| --- | --- |
| SQL analysis | Source loading, strict date validation, case-level aggregation, conditional logic, joins, CTEs, window functions and business queries. |
| Data quality | Explicit grain, retained exclusions, source checksums, full-source reconciliation and synthetic boundary tests. |
| Excel analysis | Reconciled case populations, formula-driven summaries and a per-case scenario on the Sales cohort. |
| Data communication | Tableau coverage and interval comparisons, adjustable assumptions and a lookup for individual event histories. |
| Business analysis | Scope, requirements, prioritisation, acceptance criteria, proposed process and a measured pilot design. |
| Delivery discipline | Four Jira epics and 18 tasks with user stories, acceptance criteria and dependency links. Screenshots and exports are available without a Jira account. |

## Analytical design

One case represents one **purchase-order item**. The analysis groups events by item before calculating durations. Items with multiple receipts or invoices remain in the coverage analysis and are excluded from the simple timeline comparison.

The source timestamps have no time zone. Durations measure elapsed calendar days. They cannot establish labour hours, business days or financial savings.

The [measurement contract](docs/ba/MEASUREMENT_CONTRACT.md) and [data dictionary](docs/DATA_DICTIONARY.md) define the population, eligibility rules, overlapping flags, exclusion priority and missing-value behaviour.

## Reproduce the analysis

Start with the [SQL setup](sql/README.md) to recreate the analytical tables from the original source. To use the checked exports, clone the repository and run `npm run data:prepare`. This restores [event_detail.csv.gz](data/processed/event_detail.csv.gz) to the exact CSV verified against the PostgreSQL run. See the [packaging verification](evidence/data-packaging-validation.json).

The [Tableau guide](docs/TABLEAU_USER_GUIDE.md) explains how to recreate the web data with the [comparison script](tableau/scripts/prepare-public-summary.mjs) and [item history script](tableau/scripts/prepare-public-history.mjs). The [downloadable Tableau package](tableau/Procurement_Process_Intelligence.twbx) is a separate XML-based build with structural checks. Its desktop behaviour remains untested.

Run these checks from the repository root with Node.js 22 or later and Java 17 or later.

```sh
npm run data:prepare
npm test
npm run check:provenance
npm run check:release
npm run tableau:prepare
npm run check:tableau
npm run test:tableau
npm run check:links
```

The original CSV is approximately 527 MB and is excluded from Git. `npm run data:download` obtains the publisher's archive and verifies its archive and CSV SHA-256 checksums. The pipeline converts the Windows-1252 source into UTF-8 analytical exports.

[GitHub Actions](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions/workflows/quality.yml?query=branch%3Amain) checks the project on Linux, Windows and macOS and runs PostgreSQL boundary tests. The [release record](docs/RELEASE_VALIDATION.md) covers application checks, including [signed-out Tableau access](docs/TABLEAU_ACCEPTANCE.md).

## Interpretation limits

- The log lacks the full purchase-order and invoice approval workflows, so approval delays cannot be measured.
- Repeated receipts or invoices may represent legitimate partial deliveries or recurring services.
- Invoice clearance alone cannot establish that an entire item is complete.
- Missing milestones do not prove that a case is currently open or overdue.
- Results from the eligible cohort do not automatically generalise to excluded cases.
- The scenario holds other intervals constant and cannot establish causality.
- No stakeholder interviews, client sign-off, production implementation or realised benefit are claimed.

## Source and licence

The historical BPI Challenge 2019 dataset is published by Boudewijn van Dongen under CC BY 4.0. Most recorded activity is from 2018. The analysis documents later and anomalous earlier dates. The findings reflect this historical sample.

The [MIT licence](LICENSE) covers the original project code, diagrams and documentation. Source and derived data retain the attribution obligations in [DATA_SOURCE.md](docs/DATA_SOURCE.md). Included third-party materials are described in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

> van Dongen, B.F. (2019). BPI Challenge 2019. 4TU.Centre for Research Data. https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1
