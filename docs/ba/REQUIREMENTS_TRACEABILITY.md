# Requirements and acceptance tests

Each row links a [business objective](PROJECT_CHARTER.md) to a [test](UAT_PLAN.md) and a [Jira task](../../jira/LIVE_BACKLOG.md). All requirements are mandatory except R-15, the optional walkthrough.

| ID | Requirement | Objective | Test | Jira |
| --- | --- | --- | --- | --- |
| R-01 | Identify the source, licence and checksum. Reconcile event and item counts. | BO-01, BO-04 | UAT-01 | KAN-8 |
| R-02 | Retain original text IDs and one record per purchase-order item. | BO-01 | UAT-02 | KAN-9 |
| R-03 | Show all four source categories and every scoped item, including exclusions. | BO-01 | UAT-03 | KAN-10 |
| R-04 | Derive eligibility from explicit event counts, dates and exclusion priorities. | BO-01, BO-04 | UAT-04 | KAN-11 |
| R-05 | Measure calendar days from local timestamps. Keep missing and invalid intervals blank. | BO-01, BO-02 | UAT-05 | KAN-12 |
| R-06 | Separate repeats, changes and reversals. Require evidence before classifying rework. | BO-01, BO-02 | UAT-06 | KAN-13 |
| R-07 | Report sample sizes and coverage alongside segment medians. | BO-02 | UAT-07 | KAN-14 |
| R-08 | Display each item's events, eligibility and timestamp ties in a stable order. | BO-02, BO-04 | UAT-08 | KAN-15 |
| R-09 | Define filter scope, reset behaviour and empty results. | BO-02 | UAT-09 | KAN-16 |
| R-10 | Supply editable reference and proposed process maps with previews. | BO-03 | UAT-10 | KAN-17 |
| R-11 | Link recommendations to evidence, alternative explanations and pilot measures. | BO-03 | UAT-11 | KAN-18 |
| R-12 | Rebuild the exports in PostgreSQL and record the runtime and file hashes. | BO-04 | UAT-12 | KAN-19 |
| R-13 | Package the editable Tableau workbook with its data and record application testing separately. | BO-04 | UAT-13 | KAN-20 |
| R-14 | Model a 0–50% change to one stage per item, then recalculate the median. | BO-02, BO-03 | UAT-14 | KAN-21 |
| R-15 | Explain the decision, three analytical choices and one limitation using a real item. | BO-03, BO-04 | UAT-15 | KAN-22 |
| R-16 | Deliver Excel tables, formulas, independent checks and editable Sales assumptions. | BO-01, BO-02, BO-04 | UAT-16 | KAN-23 |
| R-17 | Link Jira stories, priorities, criteria, dependencies and tests. Verify the board. | BO-03, BO-04 | UAT-17 | KAN-24 |
| R-18 | Reconcile SQL against independent results and compare equivalent Excel and Tableau scenarios. | BO-01, BO-04 | UAT-18 | KAN-25 |

## Operating requirements

| ID | Constraint |
| --- | --- |
| NFR-01 | Reviewing the results requires no paid service. |
| NFR-02 | Document Mac setup and distinguish tested platforms. |
| NFR-03 | Use portable paths and keep credentials out of the repository. |
| NFR-04 | Use public data with attribution and identify transformations. |
| NFR-05 | Record automated tests, application checks and business sign-off separately. |
| NFR-06 | Label units and categories so readers can interpret results without colour. |
