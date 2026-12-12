# Jira snapshot, 9 December 2026

The technical review covered four epics and 18 tasks. Nine tasks were Done, two were In Progress and seven were To Do. The [board capture](../evidence/jira/jira-board-technical-review.jpg) predates the [Tableau Public checks](../docs/TABLEAU_ACCEPTANCE.md).

| Reference | Key | Parent | Blocked by | Status |
| --- | --- | --- | --- | --- |
| PPI-E01 | KAN-4 | — | — | Done |
| PPI-E02 | KAN-5 | — | — | To Do |
| PPI-E03 | KAN-6 | — | — | To Do |
| PPI-E04 | KAN-7 | — | — | To Do |
| PPI-R01 | KAN-8 | KAN-4 | — | Done |
| PPI-R02 | KAN-9 | KAN-4 | KAN-8 | Done |
| PPI-R03 | KAN-10 | KAN-4 | KAN-8, KAN-9 | Done |
| PPI-R04 | KAN-11 | KAN-4 | KAN-9, KAN-10 | Done |
| PPI-R05 | KAN-12 | KAN-4 | KAN-11 | Done |
| PPI-R06 | KAN-13 | KAN-4 | KAN-11 | Done |
| PPI-R07 | KAN-14 | KAN-5 | KAN-10, KAN-12, KAN-13 | To Do |
| PPI-R08 | KAN-15 | KAN-5 | KAN-9, KAN-11, KAN-12 | To Do |
| PPI-R09 | KAN-16 | KAN-5 | KAN-14, KAN-15 | To Do |
| PPI-R10 | KAN-17 | KAN-6 | KAN-11, KAN-13 | Done |
| PPI-R11 | KAN-18 | KAN-6 | KAN-14, KAN-17 | In Progress |
| PPI-R12 | KAN-19 | KAN-7 | KAN-8, KAN-11, KAN-12 | Done |
| PPI-R13 | KAN-20 | KAN-7 | KAN-16, KAN-19 | To Do |
| PPI-R14 | KAN-21 | KAN-5 | KAN-12, KAN-14 | To Do |
| PPI-R15 | KAN-22 | KAN-6 | KAN-18, KAN-19 | To Do |
| PPI-R16 | KAN-23 | KAN-7 | KAN-19, KAN-21 | In Progress |
| PPI-R17 | KAN-24 | KAN-7 | — | Done |
| PPI-R18 | KAN-25 | KAN-7 | KAN-19, KAN-20, KAN-23 | To Do |

“Blocked by” lists prerequisite links regardless of completion. KAN-18 and KAN-23 passed their individual checks but remained In Progress because their Tableau dependencies were still open.

[Current stories](BACKLOG.md) · [Review decisions](../evidence/jira/requirement-review.json) · [Original API snapshot](live-snapshot.json) · [Verification](live-verification.json)
