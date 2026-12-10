# Procurement Process Intelligence & Improvement

**SQL · PostgreSQL · Excel · Tableau · Jira · Business analysis · Data analysis**

Which purchasing cases should an operations team investigate first, and what evidence would justify a process-improvement pilot?

This independent portfolio case study turns a public purchase-to-pay event log into a reproducible analysis and a testable business proposal. It combines SQL transformations, an Excel decision workbook, a Tableau dashboard and a Jira requirements backlog.

**Status:** public portfolio repository with verified Excel for the web calculations and a live Jira backlog: 4 epics and 18 requirement Tasks. Hosted Linux, Windows and macOS artifact checks and the PostgreSQL fixture have [passed](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions/runs/48450005315). Jira's board, hierarchy, criteria and dependency display have been inspected. Native Tableau acceptance and the public interactive dashboard remain pending; see the [release validation record](docs/RELEASE_VALIDATION.md).

![Excel workbook overview showing cohort coverage and the Sales scenario](evidence/excel/Overview.png)

*Preview rendered from the workbook. Separate [native validation evidence](evidence/excel/README.md) records the tested file and observed Excel for the web results; native screenshot bytes are retained in the private review package.*

## Review in five minutes

| Review goal | Open |
| --- | --- |
| Understand the recommendation | [Management brief](docs/ba/MANAGEMENT_BRIEF.md) |
| Review the analytical code | [SQL pipeline and business queries](sql/README.md) |
| Test a business assumption | [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx) · [Excel guide](docs/EXCEL_USER_GUIDE.md) |
| Explore the dashboard | [Tableau workbook](tableau/Procurement_Process_Intelligence.twbx) · [Tableau guide](docs/TABLEAU_USER_GUIDE.md) |
| Follow requirements to tests | [Jira backlog and live evidence](jira/README.md) · [Requirements traceability](docs/ba/REQUIREMENTS_TRACEABILITY.md) |
| Review the proposed process | [Reference and proposed process diagrams](diagrams/README.md) |
| Learn or reproduce the work | [Start here](START_HERE.md) · [Learning guide](docs/LEARNING_GUIDE.md) |

## The decision

The original source contains **1,595,923 events across 251,734 purchase-order items**. This analysis focuses on the **15,182 items** in the *3-way match, invoice after goods receipt* category.

- **Coverage matters:** 5,984 scoped items (39.42%) meet the duration-baseline rules. Every excluded item remains visible with reasons.
- **The largest median is not automatically the best target:** Logistics has a 42.54-day median goods-receipt-to-invoice interval, but only 3.89% of its scoped items enter that comparison.
- **Sales is a more defensible starting point for case review:** its 29.03-day median is supported by 1,551 eligible items and 59.43% coverage within the selected category.

The recommendation is to investigate Sales cases with purchasing and accounts-payable staff before designing a pilot. These historical comparisons do not establish an avoidable delay, its cause or a realised improvement. The [management brief](docs/ba/MANAGEMENT_BRIEF.md) explains the alternatives and evidence limits.

## What the project demonstrates

| Area | Evidence |
| --- | --- |
| SQL analysis | Source loading, strict date validation, case-level aggregation, conditional logic, joins, CTEs, window functions and business queries. |
| Data quality | Explicit grain, retained exclusions, source checksums, full-source reconciliation and synthetic boundary tests. |
| Excel analysis | Reconciled case populations, formula-driven summaries and a per-case scenario on the Sales cohort. |
| Data communication | Tableau coverage and duration comparisons, case lookup and transparent scenario assumptions. |
| Business analysis | Scope, requirements, prioritisation, acceptance criteria, proposed process and a measured pilot design. |
| Delivery discipline | Live Jira requirement Tasks with user stories, acceptance criteria, epic parents and dependency links; readable evidence is included for reviewers without Jira access. |

## Analytical design

One case is one **purchase-order item**, not one order or invoice. Events are grouped at that grain before duration comparisons are calculated. Some items have multiple receipts and invoices; the project does not force them into one matched transaction.

The output distinguishes **observed records**, **assumed scenario reductions** and **business explanations still to be validated**. Timestamps do not identify a time zone; durations are nominal calendar elapsed days, not business days or staff effort. No actual currency savings are calculated from the anonymised monetary fields.

The [measurement contract](docs/ba/MEASUREMENT_CONTRACT.md) and [data dictionary](docs/DATA_DICTIONARY.md) define the population, eligibility rules, overlapping flags, exclusion priority and missing-value behaviour.

## Reproduce the analysis

Start with the [SQL setup](sql/README.md). It explains the dedicated local database, safe reruns and how to regenerate the analytical tables from the original source. PostgreSQL performs the transformations. Tableau Public consumes CSV exports, so a paid database connector or hosted database is unnecessary.

The project requires no paid subscription. Excel uses features intended for Excel for web; Jira uses features available on Jira Free. Node.js utilities download and verify files and run the pipeline; Java validates the Tableau file structure. Those utilities support reproducibility and are not additional analytical platforms.

The largest analytical export is stored as [event_detail.csv.gz](data/processed/event_detail.csv.gz). Run `npm run data:prepare` after cloning to restore its exact checksum-verified CSV bytes; `npm test` and data-dependent npm checks also prepare it automatically. The native SQL manifest and Tableau workbook data are unchanged. See the [packaging verification](evidence/data-packaging-validation.json).

For the delivered files, with Node.js 22+ and Java 17+:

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

The original CSV is approximately 527 MB and is excluded from Git. `npm run data:download` obtains the publisher's archive and verifies its archive and CSV SHA-256 checksums. The source is Windows-1252; analytical exports are UTF-8.

[GitHub Actions](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions) separates portable artifact checks from PostgreSQL execution tests. All four jobs passed for the published analytical implementation; the [hosted execution record](evidence/github-actions-validation.json) identifies the exact checked commit and steps. Check the [release record](docs/RELEASE_VALIDATION.md) for the remaining native application gates.

## Interpretation limits

- The full purchase-order and invoice approval workflows are not provided; this project does not measure approval delays.
- Repeated receipts or invoices may represent legitimate partial deliveries or recurring services.
- Invoice clearance is a recorded milestone, not proof that an entire item is complete.
- Missing milestones do not prove that a case is currently open or overdue.
- Results from the eligible cohort do not automatically generalise to excluded cases.
- The scenario reduces one interval for each case before recalculating the cohort median. It is an assumption, not a causal forecast.
- No stakeholder interviews, client sign-off, production implementation or realised benefit are claimed.

## Source and licence

The historical BPI Challenge 2019 dataset is published by Boudewijn van Dongen under CC BY 4.0. Most recorded activity is from 2018; later and anomalous earlier dates are documented. This is an analytical exercise, not a current company benchmark.

Original project code, diagrams and documentation: [MIT](LICENSE). Source and derived data retain the attribution obligations in [DATA_SOURCE.md](docs/DATA_SOURCE.md). Included third-party materials are described in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

> van Dongen, B.F. (2019). BPI Challenge 2019. 4TU.Centre for Research Data. https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1
