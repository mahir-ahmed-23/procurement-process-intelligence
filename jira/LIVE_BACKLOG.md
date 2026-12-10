# Live Jira backlog

Created and read back on **9 December 2026** in **My Data Science Team (KAN)**. [Open the procurement work items](https://mahirahmed.atlassian.net/issues?jql=project%20%3D%20KAN%20AND%20labels%20%3D%20%22procurement-process-intelligence%22%20ORDER%20BY%20key%20ASC). Jira access requires permission; all requirement content is also included in [the readable backlog](BACKLOG.md).

The existing board contains four procurement epics and 18 Task work items with user stories. All **18 parent relationships** and **33 directed dependency links** were checked against the source. These are acceptance-review items; actual technical reviews now leave **9 requirements Done, 2 In Progress and 7 To Do**. The measurement-quality epic KAN-4 is also Done after its six children passed. Initial To Do statuses and current review transitions do not reconstruct development history. KAN-24 is Done after technical acceptance of the Jira backlog. Representative native rendering was inspected; [written results and private capture metadata](../evidence/jira/README.md) are retained. No public Jira access or business-user approval is claimed.

| Portfolio reference | Live work item | Type | Parent | Status |
| --- | --- | --- | --- | --- |
| PPI-E01 | [KAN-4: Trust the population and measurements](https://mahirahmed.atlassian.net/browse/KAN-4) | Epic | — | Done |
| PPI-E02 | [KAN-5: Make findings inspectable](https://mahirahmed.atlassian.net/browse/KAN-5) | Epic | — | To Do |
| PPI-E03 | [KAN-6: Translate evidence into a testable proposal](https://mahirahmed.atlassian.net/browse/KAN-6) | Epic | — | To Do |
| PPI-E04 | [KAN-7: Deliver a reproducible portfolio](https://mahirahmed.atlassian.net/browse/KAN-7) | Epic | — | To Do |
| PPI-R01 | [KAN-8: Verify the public source and reconcile its population](https://mahirahmed.atlassian.net/browse/KAN-8) | Task | KAN-4 | Done |
| PPI-R02 | [KAN-9: Preserve the purchase-order-item grain](https://mahirahmed.atlassian.net/browse/KAN-9) | Task | KAN-4 | Done |
| PPI-R03 | [KAN-10: Show the full population and scoped coverage](https://mahirahmed.atlassian.net/browse/KAN-10) | Task | KAN-4 | Done |
| PPI-R04 | [KAN-11: Apply deterministic eligibility and exclusion rules](https://mahirahmed.atlassian.net/browse/KAN-11) | Task | KAN-4 | Done |
| PPI-R05 | [KAN-12: Measure recorded calendar intervals correctly](https://mahirahmed.atlassian.net/browse/KAN-12) | Task | KAN-4 | Done |
| PPI-R06 | [KAN-13: Separate observed complexity from confirmed rework](https://mahirahmed.atlassian.net/browse/KAN-13) | Task | KAN-4 | Done |
| PPI-R07 | [KAN-14: Compare spend areas with counts and coverage](https://mahirahmed.atlassian.net/browse/KAN-14) | Task | KAN-5 | To Do |
| PPI-R08 | [KAN-15: Inspect the events behind an individual case](https://mahirahmed.atlassian.net/browse/KAN-15) | Task | KAN-5 | To Do |
| PPI-R09 | [KAN-16: Verify Tableau filters and empty results](https://mahirahmed.atlassian.net/browse/KAN-16) | Task | KAN-5 | To Do |
| PPI-R10 | [KAN-17: Explain the reference and proposed processes](https://mahirahmed.atlassian.net/browse/KAN-17) | Task | KAN-6 | Done |
| PPI-R11 | [KAN-18: Support the recommendation with a bounded pilot design](https://mahirahmed.atlassian.net/browse/KAN-18) | Task | KAN-6 | In Progress |
| PPI-R12 | [KAN-19: Reproduce the analytical tables in PostgreSQL](https://mahirahmed.atlassian.net/browse/KAN-19) | Task | KAN-7 | Done |
| PPI-R13 | [KAN-20: Inspect the packaged Tableau workbook natively](https://mahirahmed.atlassian.net/browse/KAN-20) | Task | KAN-7 | To Do |
| PPI-R14 | [KAN-21: Calculate the hypothetical scenario per case](https://mahirahmed.atlassian.net/browse/KAN-21) | Task | KAN-5 | To Do |
| PPI-R15 | [KAN-22: Explain the decisions in a junior analyst walkthrough](https://mahirahmed.atlassian.net/browse/KAN-22) | Task | KAN-6 | To Do |
| PPI-R16 | [KAN-23: Validate the Excel analysis and scenario workbook](https://mahirahmed.atlassian.net/browse/KAN-23) | Task | KAN-7 | In Progress |
| PPI-R17 | [KAN-24: Import and inspect the requirements backlog in Jira](https://mahirahmed.atlassian.net/browse/KAN-24) | Task | KAN-7 | Done |
| PPI-R18 | [KAN-25: Reconcile SQL outputs and matching workbook selections](https://mahirahmed.atlassian.net/browse/KAN-25) | Task | KAN-7 | To Do |

## Current technical review

[Per-requirement evidence and open gates](../evidence/jira/requirement-review.json) justify every current status. R-01–R-06, R-10, R-12 and R-17 passed. R-11 and R-16 passed their own criteria but remain In Progress to preserve strict dependencies on the still-open Tableau checks in R-07 and R-14. R-07–R-09, R-13–R-15 and R-18 remain To Do; R-15 requires the author's later practice explanation and is not claimed as observed.

The [final board observation and private capture metadata](../evidence/jira/requirement-review.json) record **7 To Do / 2 In Progress / 9 Done** requirement cards. Native capture bytes are retained privately and are not distributed here. Four epics are separate from those task-card counts. All actual review transitions are retained in the API snapshot; no criteria or dependencies were removed.

## Verification record

[Structured snapshot](live-snapshot.json) · [Verification result](live-verification.json) · [Source backlog](backlog.json) · [Local CSV checks](validation.json)

The snapshot includes selected project fields and dependency IDs. Account identifiers, email addresses, avatars and authentication data are excluded. It is a dated read-back, not a live synchronisation service.

## Dependency direction

Each row means the prerequisite **blocks** the dependent requirement. These links show review dependencies, not an assertion that every predecessor has passed.

| Prerequisite | Dependent |
| --- | --- |
| PPI-R01 / KAN-8 | PPI-R02 / KAN-9 |
| PPI-R01 / KAN-8 | PPI-R03 / KAN-10 |
| PPI-R02 / KAN-9 | PPI-R03 / KAN-10 |
| PPI-R02 / KAN-9 | PPI-R04 / KAN-11 |
| PPI-R03 / KAN-10 | PPI-R04 / KAN-11 |
| PPI-R04 / KAN-11 | PPI-R05 / KAN-12 |
| PPI-R04 / KAN-11 | PPI-R06 / KAN-13 |
| PPI-R03 / KAN-10 | PPI-R07 / KAN-14 |
| PPI-R05 / KAN-12 | PPI-R07 / KAN-14 |
| PPI-R06 / KAN-13 | PPI-R07 / KAN-14 |
| PPI-R02 / KAN-9 | PPI-R08 / KAN-15 |
| PPI-R04 / KAN-11 | PPI-R08 / KAN-15 |
| PPI-R05 / KAN-12 | PPI-R08 / KAN-15 |
| PPI-R07 / KAN-14 | PPI-R09 / KAN-16 |
| PPI-R08 / KAN-15 | PPI-R09 / KAN-16 |
| PPI-R04 / KAN-11 | PPI-R10 / KAN-17 |
| PPI-R06 / KAN-13 | PPI-R10 / KAN-17 |
| PPI-R07 / KAN-14 | PPI-R11 / KAN-18 |
| PPI-R10 / KAN-17 | PPI-R11 / KAN-18 |
| PPI-R01 / KAN-8 | PPI-R12 / KAN-19 |
| PPI-R04 / KAN-11 | PPI-R12 / KAN-19 |
| PPI-R05 / KAN-12 | PPI-R12 / KAN-19 |
| PPI-R09 / KAN-16 | PPI-R13 / KAN-20 |
| PPI-R12 / KAN-19 | PPI-R13 / KAN-20 |
| PPI-R05 / KAN-12 | PPI-R14 / KAN-21 |
| PPI-R07 / KAN-14 | PPI-R14 / KAN-21 |
| PPI-R11 / KAN-18 | PPI-R15 / KAN-22 |
| PPI-R12 / KAN-19 | PPI-R15 / KAN-22 |
| PPI-R12 / KAN-19 | PPI-R16 / KAN-23 |
| PPI-R14 / KAN-21 | PPI-R16 / KAN-23 |
| PPI-R12 / KAN-19 | PPI-R18 / KAN-25 |
| PPI-R13 / KAN-20 | PPI-R18 / KAN-25 |
| PPI-R16 / KAN-23 | PPI-R18 / KAN-25 |

## Genuine workflow example

KAN-24 moved from **To Do → In Progress → Done** during the actual API and native visual review. The stored status and Jira changelog confirm both transitions. Its description records the representative UI checks and the separate full API coverage. Completion is technical acceptance of UAT-17; no invented development history, sprints, effort estimates or stakeholder approvals were added.

Run `node jira/verify-live-snapshot.mjs` to check this captured state against the source backlog. The command validates the saved snapshot only; a fresh connector query is needed to confirm later Jira changes.
