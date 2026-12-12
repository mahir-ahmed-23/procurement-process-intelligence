# User acceptance test plan

This is an acceptance plan for the portfolio. **No business stakeholder has performed or signed off these tests.** Automated verification can support these checks, but does not replace native Tableau inspection or review by the intended user. The release validation record is authoritative for executed checks and known limitations.

## Test conditions

- Use the documented public dataset version and checksum.
- Use a clean copy of the release package, not a development directory with hidden dependencies.
- Record operating system, tool version, input version, result and evidence for each executed check.
- Treat counts as purchase-order **items**, unless a measure explicitly says purchase documents.
- The CSV timestamps have no timezone offset. Use the recorded local timestamps consistently; do not imply timezone-normalised or daylight-saving-adjusted intervals. Duration is recorded calendar time.
- A test remains **Not executed** until there is a recorded actual result. A planned expected result is not a pass.

## Acceptance cases

| ID | Action | Expected result | Evidence to record |
| --- | --- | --- | --- |
| UAT-01 | Download the documented input; check checksum and parsing totals. | Exact source version is identified; source reconciliation matches or explains every discrepancy; comma/quote-containing fields remain intact. | Input hash, parser/run log and reconciliation table. |
| UAT-02 | Select a purchase document with multiple items and inspect its cases. | Each item retains its own case ID and metrics; case count differs from order count when appropriate. | Source rows and corresponding case-level records. |
| UAT-03 | Compare source category totals, selected-category total and eligibility groups. | Category totals reconcile to the source; eligibility groups reconcile to the selected scope without dropping complex cases. | Population and eligibility tables. |
| UAT-04 | Inspect one eligible case and examples excluded for missing, repeated and out-of-order milestones. | Every outcome agrees with the published deterministic rule; all relevant flags remain visible even if one primary exclusion label is used. | Case IDs, event lists and eligibility results. |
| UAT-05 | Independently subtract timestamps for several eligible cases; inspect null and out-of-order examples. | Durations agree within declared precision; no missing duration is displayed as zero; invalid intervals are flagged, not silently clamped. | Hand calculation and matching analytical rows. |
| UAT-06 | Inspect a repeated-receipt case and a case with a change/reversal event. | Distinct event patterns are retained; interface and memo avoid equating either pattern with proven rework or misconduct. | Event rows and labels/screenshots. |
| UAT-07 | Recompute one displayed segment's count and duration statistic from eligible case rows. | Displayed statistic and denominator agree; omitted/small groups are explained; filters do not mix eligible and ineligible duration rows. | Calculation, source rows and Tableau screenshot. |
| UAT-08 | Open a case with equal event timestamps and one complex case. | Sequence is deterministic, ties are disclosed and no unsupported receipt-to-invoice matching is presented. | Case-detail output and sort rule. |
| UAT-09 | Open the Tableau workbook, apply each filter, combine filters to produce no matching rows and reset. | Filter scope is clear; counts respond consistently; empty results are understandable; reset restores the default view. | Tableau version, screenshots and actual observations. |
| UAT-10 | Open both draw.io files and inspect SVG previews. | Nodes and connectors are editable; labels are readable; reference/proposed status is clear; full approval workflows are not invented. | Native import result and preview inspection. |
| UAT-11 | Trace the management recommendation to its supporting analysis. | Observation, hypothesis and proposed action are distinguishable; alternatives and measurement plan are explicit; no realised savings claim appears. | Memo references and reviewer notes. |
| UAT-12 | Execute PostgreSQL SQL from the documented setup using clean public-source inputs and a dedicated project database. | Pipeline completes and reproduces the analytical outputs within documented numeric/ordering rules; no unrelated database objects are modified. | PostgreSQL version, command/result log and output checksums/reconciliation. |
| UAT-13 | Open the packaged workbook in Tableau Public and inspect every sheet and dashboard. | All data resolves; titles, filters and calculations render correctly; no missing fields or clipped labels; actual native test result is recorded. | Tableau version and screenshots of all views. |
| UAT-14 | Change scenario stage, set reduction to 0%, 10% and 50%, and apply a spend-area filter. Independently recalculate each selected eligible case before finding the median. | At 0%, revised durations equal baseline. Other settings apply only to the selected stage and eligible cohort; no negative duration results. Labels identify a hypothetical assumption. Native controls and offline formulas are tested separately. | Per-case arithmetic check, selected parameters/filter, Tableau screenshot and separate native/offline results. |
| UAT-15 | Explain the project using the README and learning guide without reading source code aloud. | Reviewer can identify the problem, dataset grain, cohort choice, recommendation and main limitation. | Short reviewer notes; no fabricated interview outcome. |
| UAT-16 | Open the Excel workbook in Excel for web; inspect its Tables, extract and reconciliation, filter a Table and change the scenario assumption. | The stated extract reconciles to source outputs; Tables and formula summaries remain usable; 0% reproduces baseline and 10%/50% apply per case; no formula errors or clipped critical labels. | Excel environment/date, extract counts, formula checks, native screenshots and separate offline/native results. Optional manual PivotTable practice has a separate result and is not claimed as delivered. |
| UAT-17 | Validate the Jira files, create the backlog in the approved personal project, inspect all epics and requirement Tasks, and exercise the board workflow on a documented example. | 4 epics and 18 Tasks containing user stories appear once; every Task has its intended parent, criteria, priority and traceability reference; a real key map and creation record exist; no paid feature is needed. | Local validation, connector creation/read-back results, actual key mapping and rendered-interface screenshots. API checks and representative native visual inspection passed; KAN-24 completed technical acceptance. See the [native Jira record](../../evidence/jira/native-validation.json). This is not business-user acceptance. |
| UAT-18 | Compare SQL output records with reference results; recompute the Excel extract and selected Tableau/Excel scenarios from case rows. | Counts, IDs, eligibility flags and measures agree under documented tolerance; the same case selection gives the same aggregates; unexpected mismatches fail the check. | Source/output hashes, comparison report, extract definition and matched scenario inputs/results. |

## Tableau Public follow-up

On 11 December 2026, the [published web edition](../TABLEAU_ACCEPTANCE.md) passed browser checks for coverage, interval comparisons, what-if scenarios and event lookup. All four tabs opened while signed out. The [observations](../../evidence/tableau-public-validation.json) apply to the web edition. The separate desktop checklist and business-user review remain open.

## Recorded technical review on 9 December 2026

The [per-requirement review](../../evidence/jira/requirement-review.json) records the evidence inspected and the actual Jira transitions on 9 December 2026. These are technical outcomes, not a business stakeholder's acceptance. The approved native capture files are included with their filenames and SHA-256 hashes.

| Requirements | Technical outcome | Remaining condition |
| --- | --- | --- |
| R-01–R-06, R-10, R-12, R-17 | Done | Retained source, SQL, diagram and Jira evidence supports the criteria and prerequisites. |
| R-11 | Own criteria pass; In Progress | R-07's native Tableau comparison remains open. |
| R-16 | Own criteria pass; In Progress | R-14's native Tableau scenario/control checks remain open. |
| R-07–R-09, R-13, R-14, R-18 | Pending; To Do | Data/package checks alone do not satisfy the planned native Tableau inspection and matched selections. |
| R-15 | Guide delivered; To Do | Mahir's own explanation/practice has not been observed and is intended for his later review. |

The measurement-quality epic completed after its six child requirements passed. Strict dependencies remain intact, and the [native board screenshot](../../evidence/jira/jira-board-technical-review.jpg) records 7 To Do, 2 In Progress and 9 Done requirement cards.

## Boundary fixtures for automated checks

These fixtures are specifications, not additional historical records. Keep them separate from production outputs.

| Fixture | Input characteristic | Required behaviour |
| --- | --- | --- |
| F-01 | Same purchase document, two different item IDs | Two distinct cases. |
| F-02 | Quoted descriptive field contains a comma and escaped quotation mark | One correctly parsed field; no shifted columns. |
| F-03 | One required milestone is absent | Ineligible duration cohort; missing milestone identified. |
| F-04 | Two goods-receipt events | Complex/repeated flag; no automatic rework label. |
| F-05 | Invoice timestamp precedes goods receipt in the after-receipt category | Ordering exception; no valid nonnegative duration fabricated. |
| F-06 | Two milestones share a timestamp | Zero elapsed duration is valid when ordering rules allow equality; no invented sub-second ordering. |
| F-07 | A known pair of timezone-free timestamps processed on two machines | Identical recorded-time differences; no implicit conversion using the machine's local timezone. |
| F-08 | Empty filtered result | No divide-by-zero, misleading zero-duration KPI or stale prior selection. |
| F-09 | One of each milestone plus a subsequent invoice or vendor debit memo | Ineligible simple-flow baseline with a separate other-financial-event flag; no automatic reversal label. |
| F-10 | Both a missing milestone and a change marker | Primary reason follows the documented precedence; both underlying conditions remain inspectable. |
| F-11 | Eligible cases with different stage proportions; selected-stage reduction of 0%, 10% and 50% | Transform each case before aggregation; 0% reproduces baseline; revised median is not calculated by subtracting a percentage of a separate stage median. |

## Outcome recording

Use one of: **Pass**, **Fail**, **Not executed**, **Blocked**, or **Not applicable—with reason**. Record evidence and any defect for each actual execution. Preserve failed checks until a retest record explains the fix. Native application checks and a business user's acceptance remain separate from automated file and data checks.
