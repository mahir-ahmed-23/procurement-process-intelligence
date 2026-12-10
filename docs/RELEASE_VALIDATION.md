# Release validation — 0.2.0 review candidate

Prepared 9 December 2026. The analytical implementation uses PostgreSQL, with Excel, Tableau and Jira artifacts for Business Analyst and Data Analyst review. This record distinguishes executed checks from native application acceptance and public publication.

## Delivered

- An executable PostgreSQL pipeline, eight business queries, native boundary tests and six analytical CSVs.
- An Excel workbook with six sheets, two native Tables, formula summaries, an editable per-case Sales scenario and two charts.
- A self-contained Tableau workbook with four dashboards and 18 worksheets.
- A live Jira backlog with four epics and 18 requirement Tasks containing user stories, acceptance criteria, priorities and traceability; readable exports are included.
- Editable process diagrams, a business charter, measurement contract, proposed pilot, management brief and learning guide.
- Source provenance, execution evidence, independent reconciliation and portable verification tools.

## Executed checks

| Area | Observed result | Evidence |
| --- | --- | --- |
| Original source | Pinned archive/CSV verified. Full-source audit reconciles 1,595,923 events and 251,734 cases with unique event IDs and consistent reviewed attributes. | [Source review](../evidence/source-review.json), [source provenance](DATA_SOURCE.md) |
| Native PostgreSQL | PostgreSQL 17.7 executed the full historical pipeline on Linux; all six CSVs exported successfully. Code, source and output hashes are recorded. | [Execution record](../evidence/sql/execution.json), [manifest](../data/processed/run-summary.json) |
| Migration | Every detailed case, interval and event field matches the prior validated snapshot, including exact numeric values; zero differences. CSV quoting and row order may differ. | [Migration comparison](../evidence/sql/migration-comparison.json) |
| Exported data | 15,182 case rows, 17,952 interval rows and 319,233 event rows pass grain, coverage, eligibility, timestamp and arithmetic checks. | [Release data checks](../evidence/release-data-checks.json) |
| Independent source comparison | Every exported item and event independently reconciles to the pinned original; zero differences across 1,543,332 checked values. | [Source reconciliation](../evidence/source-reconciliation.json) |
| PostgreSQL boundary and safety cases | The 17-case, 73-event fixture and additional SQL contracts pass. Includes strict dates, quoted CSV, null/tied times, invalid scenarios, rollback, foreign schema markers and external dependencies. | [Integration tests](../evidence/sql/integration-tests.json), [fixture execution](../evidence/sql/fixture-execution.json) |
| Excel | All 15,182 index rows and 1,551 Sales rows reconcile. Native Excel for the web opening, scenario recalculation, charts, Sales filter, nine Match results and save/reopen were observed. Native layout defects were fixed and retested. | [Excel evidence](../evidence/excel/README.md), [native record](../evidence/excel/native-web-validation.json) |
| Tableau structure | 639 schema/reference/package checks pass. Three deliberately broken workbooks are rejected. | [Structure](../evidence/tableau-validation.json), [negative tests](../evidence/tableau-negative-validation.json) |
| Jira files | Four epics, 18 Task work items containing user stories and their traceability round-trip through CSV; six targeted validation tests pass. | [Jira validation](../jira/validation.json), [Jira guide](../jira/README.md) |
| Live Jira | Created 22 work items through the connected Atlassian API in KAN: epics KAN-4–KAN-7 and requirements KAN-8–KAN-25. API read-back evidence records actual parents, fields, dependency links and review status. The fresh-import CSV was not used for this creation. | [Real key mapping](../jira/LIVE_BACKLOG.md), [live verification](../jira/live-verification.json) |
| Requirement review | Actual evidence-based review records 9 requirements Done, 2 In Progress and 7 To Do. The measurement epic completed after all six children passed. Two requirements have passing individual criteria but remain In Progress under strict Tableau prerequisites. Mahir's later explanation exercise is unobserved. | [Per-requirement assessments and transitions](../evidence/jira/requirement-review.json) |
| Process diagrams | The unchanged reference and proposed diagrams were previously imported into diagrams.net and visually inspected. | [Native diagram evidence](../evidence/drawio-native-validation.json) |
| Independent review | Measurement logic, SQL safeguards, BA reasoning and honest acceptance claims reviewed; identified defects were fixed and the affected checks rerun. | [Review record](REVIEW.md) |
| Fresh package | A clean Git-tree extraction in a directory containing spaces passed artifact checks and native PostgreSQL fixture tests without the original source download. | [Package validation](../evidence/package-validation.json) |
| Compressed analytical export | The 2,500,298-byte gzip archive restores the original 47,403,286-byte event CSV exactly. Seven safety tests pass. A fresh temporary copy without the expanded event CSV or Tableau staging data passed preparation, provenance, analytical, Excel, Tableau and documentation checks. Hosted operating-system results are recorded separately below. | [Packaging verification](../evidence/data-packaging-validation.json) |

Assertion totals in reports include repeated field and row checks; they are not counts of distinct test scenarios. File/schema checks do not replace native application execution.

## Remaining acceptance and publication gates

| Gate | Status | Required evidence |
| --- | --- | --- |
| Native Excel for web | **Executed — core review passed** | Six sheets, scenario recalculation, charts, filtering, reconciliation and save/reopen checked. Final title-only revision opened and recalculated. DOI navigation and chart editing were not exercised; see exact scope in the native record. |
| Native Excel PivotTable | **Not included / optional exercise** | The delivered workbook uses native Tables and formula summaries. Complete the separate PivotTable exercise before claiming hands-on PivotTable validation. |
| Native Tableau | **Not run** | Open in Tableau Desktop Public Edition and verify calculations, layout, filters, case lookup and scenario behaviour against the acceptance checklist. |
| Jira visual acceptance | **Passed — technical acceptance** | Board columns, representative epic children, numbered criteria and dependency directions inspected. Genuine screenshots are published with explicit approval alongside observations and capture hashes. UAT-17 completed through the actual KAN-24 Done transition. Complete API coverage and representative visual coverage are distinguished; no business-user approval is claimed. |
| Local M1 Pro runtime | **Not run** | Hosted macOS artifact checks passed; they do not validate the user's local machine or Tableau Desktop. Confirm macOS compatibility and execute locally if local acceptance is required. Native PostgreSQL evidence here is Linux-only. |
| Hosted GitHub CI | **Passed — four jobs** | [Run 48450005315](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions/runs/48450005315) passed Linux, Windows and macOS artifact checks plus the PostgreSQL boundary/safety fixture on commit `0c77517fbb12e0db04598bb4a2a841882fabf44f`. [Recorded job/step results](../evidence/github-actions-validation.json); later commit checks are visible in [Actions](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions). |
| Public GitHub repository | **Published** | [Procurement Process Intelligence](https://github.com/mahir-ahmed-23/procurement-process-intelligence) includes reproducible code, public-source data, workbooks, business analysis documents and evidence. The checked native Excel/Jira screenshots are included with explicit publication approval, alongside capture hashes and observed results. |
| Public interactive dashboard | **Not published** | Tableau native acceptance and Tableau Public sign-in/publication remain required. The packaged workbook is available in the repository; it is not a live dashboard URL. |
| Business-user acceptance | **Not performed** | This is an independent case study. No stakeholder interviews, client sign-off, implemented pilot or realised benefit are claimed. |

See the [Tableau checklist](TABLEAU_ACCEPTANCE.md), [Excel guide](EXCEL_USER_GUIDE.md) and [Jira guide](../jira/README.md) for the remaining application-specific steps.
