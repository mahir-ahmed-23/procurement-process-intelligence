# Procurement acceptance backlog

Generated from [backlog.json](backlog.json) by [build-import.mjs](build-import.mjs). Edit the JSON and regenerate; do not edit the CSV separately.

A fresh CSV import begins To Do as a new acceptance-review queue. Current project statuses and actual review evidence are recorded separately in LIVE_BACKLOG.md and live-verification.json; the CSV does not reconstruct completed work history. No stakeholder sign-off is implied.

**References such as PPI-R01 are portfolio identifiers, not live Jira keys.** Requirements are represented as **Task** work items containing user stories because the selected KAN project supports Epic → Task. See [live key mapping](LIVE_BACKLOG.md) and [live verification](live-verification.json); local generation does not contact Jira or establish native UI acceptance. See [setup and import](README.md), [requirements](../docs/ba/REQUIREMENTS_TRACEABILITY.md) and [UAT](../docs/ba/UAT_PLAN.md).

| Epic | Intended outcome | Requirement tasks |
| --- | --- | ---: |
| PPI-E01: Trust the population and measurements | BO-01 | 6 |
| PPI-E02: Make findings inspectable | BO-02 | 4 |
| PPI-E03: Translate evidence into a testable proposal | BO-03 | 3 |
| PPI-E04: Deliver a reproducible portfolio | BO-04 | 5 |

## PPI-E01 — Trust the population and measurements

Establish source provenance, item-level grain and deterministic measures before interpreting a purchasing interval.

### PPI-R01 — Verify the public source and reconcile its population

As a data analyst, I want a traceable public input so that I can reproduce the analysis and explain its permitted use.

**Traceability:** R-01 / UAT-01 · **Priority:** Highest (Must) · **Initial acceptance status:** To Do

**Reason:** Every later finding depends on using the correct input and population.

Acceptance criteria:

1. Given the documented BPI 2019 download, when its SHA-256 is calculated, then it matches the recorded source version before transformation.
2. The parsed source reconciles to 1,595,923 events and 251,734 distinct purchase-order-item cases, or the release explicitly fails with the discrepancy.
3. The source licence, attribution, Windows-1252 encoding and timestamp limitations are documented; comma and quote fields survive parsing.

**Depends on:** None.

**Artifacts:** [docs/DATA_SOURCE.md](../docs/DATA_SOURCE.md) · [data/provenance/source_metadata.json](../data/provenance/source_metadata.json) · [data/provenance/source_profile.json](../data/provenance/source_profile.json)

### PPI-R02 — Preserve the purchase-order-item grain

As a purchasing reviewer, I want separate records for separate order items so that multi-item orders do not distort the analysis.

**Traceability:** R-02 / UAT-02 · **Priority:** Highest (Must) · **Initial acceptance status:** To Do

**Reason:** Merging order items would change denominators and produce incorrect milestone relationships.

Acceptance criteria:

1. Case identifiers remain text and one output row represents exactly one scoped source case.
2. A fixture containing two item IDs for the same purchase document produces two case rows.
3. Labels distinguish item counts from purchase-document counts; no item-level total is described as a number of orders.

**Depends on:** PPI-R01.

**Artifacts:** [docs/DATA_DICTIONARY.md](../docs/DATA_DICTIONARY.md) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv)

### PPI-R03 — Show the full population and scoped coverage

As an operations lead, I want to see how many items the duration baseline represents so that I do not generalise a selected sample to all procurement.

**Traceability:** R-03 / UAT-03 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Coverage is necessary to interpret any duration ranking.

Acceptance criteria:

1. All four source categories remain in the population context and sum to 251,734 cases.
2. The selected invoice-after-goods-receipt category contains 15,182 cases and 319,233 events.
3. Every selected case appears exactly once in the additive eligibility coverage view, including complex and incomplete cases.

**Depends on:** PPI-R01, PPI-R02.

**Artifacts:** [data/provenance/source_profile.json](../data/provenance/source_profile.json) · [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv)

### PPI-R04 — Apply deterministic eligibility and exclusion rules

As a data analyst, I want explicit eligibility rules so that another reviewer can reconstruct each inclusion decision.

**Traceability:** R-04 / UAT-04 · **Priority:** Highest (Must) · **Initial acceptance status:** To Do

**Reason:** Hidden exclusions could make the baseline appear more representative or faster than it is.

Acceptance criteria:

1. The simple-flow rules and primary-reason precedence match the measurement contract; overlapping flags remain available.
2. The reference dataset yields 5,984 eligible and 9,198 excluded scoped cases.
3. Missing, repeated, changed, out-of-window and out-of-order fixture cases receive the specified flags and primary reasons.

**Depends on:** PPI-R02, PPI-R03.

**Artifacts:** [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [tests/fixtures/expected.json](../tests/fixtures/expected.json) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv)

### PPI-R05 — Measure recorded calendar intervals correctly

As an analyst, I want correctly defined milestone intervals so that missing dates or timezone assumptions do not manufacture performance results.

**Traceability:** R-05 / UAT-05 · **Priority:** Highest (Must) · **Initial acceptance status:** To Do

**Reason:** Duration correctness is a release gate for every chart and scenario.

Acceptance criteria:

1. Eligible stage durations use recorded timestamp differences divided by 86,400 seconds per day and sum to the per-case total within documented numeric tolerance.
2. Ineligible validated durations stay null; missing milestones never become zero, and negative intervals are flagged rather than clamped.
3. Equal milestone timestamps can produce a valid zero interval and carry a tie flag; strict date parsing rejects impossible calendar dates.

**Depends on:** PPI-R04.

**Artifacts:** [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [data/processed/stage_metrics.csv](../data/processed/stage_metrics.csv) · [tests/fixtures/expected.json](../tests/fixtures/expected.json)

### PPI-R06 — Separate observed complexity from confirmed rework

As a business analyst, I want neutral event-pattern labels so that legitimate partial transactions are not presented as process failures.

**Traceability:** R-06 / UAT-06 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Unsupported causal labels would undermine the business recommendation.

Acceptance criteria:

1. Repeated milestones, change/reversal markers and other financial events are distinguishable in the data and dictionary.
2. A repeated receipt fixture is not labelled proven rework, fraud or supplier fault.
3. The recommendation acknowledges that legitimate posting, contract and partial-transaction explanations require operational review.

**Depends on:** PPI-R04.

**Artifacts:** [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [docs/ba/MANAGEMENT_BRIEF.md](../docs/ba/MANAGEMENT_BRIEF.md)

## PPI-E02 — Make findings inspectable

Help a reviewer compare segments and inspect the cases behind a finding without hiding coverage or uncertainty.

### PPI-R07 — Compare spend areas with counts and coverage

As an operations lead, I want interval comparisons with sample sizes and coverage so that I can choose a sensible investigation target.

**Traceability:** R-07 / UAT-07 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** The proposed Sales review is based on sample context as well as interval length.

Acceptance criteria:

1. Segment statistics use eligible cases only, while scoped counts include the excluded cases for that segment.
2. Sales reproduces 1,551 eligible out of 2,610 scoped items and a 29.03-day receipt-to-invoice median at two decimals.
3. Logistics coverage is shown as 179 of 4,602 items; its longer simple-cohort median is not presented as evidence of worse overall performance.

**Depends on:** PPI-R03, PPI-R05, PPI-R06.

**Artifacts:** [docs/ba/MANAGEMENT_BRIEF.md](../docs/ba/MANAGEMENT_BRIEF.md) · [evidence/management-brief.json](../evidence/management-brief.json) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv)

### PPI-R08 — Inspect the events behind an individual case

As a reviewer, I want a case's recorded events and eligibility context so that I can challenge an aggregate finding.

**Traceability:** R-08 / UAT-08 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Case inspection makes the aggregate claim auditable.

Acceptance criteria:

1. An exact case-ID lookup exposes the selected case's recorded events, timestamps and eligibility status.
2. Tied timestamps use a documented stable display tie-break; the interface does not claim that it proves the actual business sequence.
3. A complex case is inspectable without inventing receipt-to-invoice matching.

**Depends on:** PPI-R02, PPI-R04, PPI-R05.

**Artifacts:** [data/processed/event_detail.csv.gz](../data/processed/event_detail.csv.gz) · [docs/TABLEAU_USER_GUIDE.md](../docs/TABLEAU_USER_GUIDE.md) · [docs/TABLEAU_ACCEPTANCE.md](../docs/TABLEAU_ACCEPTANCE.md)

### PPI-R09 — Verify Tableau filters and empty results

As a dashboard user, I want clear filtering and a reset path so that I understand which population every number describes.

**Traceability:** R-09 / UAT-09 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** A correct formula can still mislead if controls select different populations.

Acceptance criteria:

1. Native Tableau checks record each control's scope and compare filtered counts with the underlying rows.
2. An unmatched case-ID lookup or other empty selection displays an understandable empty result, not a misleading zero-duration KPI.
3. Resetting controls restores the documented defaults without stale selections.

**Depends on:** PPI-R07, PPI-R08.

**Artifacts:** [docs/TABLEAU_USER_GUIDE.md](../docs/TABLEAU_USER_GUIDE.md) · [docs/TABLEAU_ACCEPTANCE.md](../docs/TABLEAU_ACCEPTANCE.md)

### PPI-R14 — Calculate the hypothetical scenario per case

As an analyst, I want a transparent stage-reduction sensitivity test so that I can explain how an assumption changes the selected cohort's total interval.

**Traceability:** R-14 / UAT-14 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Reducing a separately aggregated stage median would produce an invalid scenario total.

Acceptance criteria:

1. A selected stage reduction from 0% to 50% is applied to each eligible case before the revised total median is calculated.
2. At 0%, revised results equal baseline; 10% and 50% agree with independent per-case arithmetic for the same selected cohort.
3. Assumptions and population are visible; the result is not labelled a forecast, labour saving or achieved benefit.

**Depends on:** PPI-R05, PPI-R07.

**Artifacts:** [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [docs/TABLEAU_USER_GUIDE.md](../docs/TABLEAU_USER_GUIDE.md) · [docs/ba/UAT_PLAN.md](../docs/ba/UAT_PLAN.md)

## PPI-E03 — Translate evidence into a testable proposal

Connect observed evidence to requirements, a bounded process proposal and an honest evaluation plan.

### PPI-R10 — Explain the reference and proposed processes

As a business analyst, I want separate editable reference and proposed maps so that the suggested control is distinguishable from the observed process.

**Traceability:** R-10 / UAT-10 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** The process comparison explains what would change and where evidence is still needed.

Acceptance criteria:

1. Both process files open with editable shapes and connectors, and their previews have readable labels.
2. The reference map does not invent a complete approval workflow from the event log.
3. The proposed monitoring map includes operational review before an intervention and is labelled as a proposal.

**Depends on:** PPI-R04, PPI-R06.

**Artifacts:** [diagrams/README.md](../diagrams/README.md) · [diagrams/01_reference_process.drawio](../diagrams/01_reference_process.drawio) · [diagrams/02_proposed_monitoring_process.drawio](../diagrams/02_proposed_monitoring_process.drawio)

### PPI-R11 — Support the recommendation with a bounded pilot design

As an operations lead, I want a recommendation with alternatives and evaluation rules so that an observed gap does not become an unsupported rollout decision.

**Traceability:** R-11 / UAT-11 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** The portfolio must demonstrate decision reasoning, not just dashboard production.

Acceptance criteria:

1. The Sales case-review recommendation links to its counts, interval statistics and selection limitations.
2. The pilot states an operational decision gate, proposed ownership, guardrails, comparison approach and continue/revise/stop decision.
3. No real stakeholder approval, implemented improvement, currency savings or causal effect is claimed.

**Depends on:** PPI-R07, PPI-R10.

**Artifacts:** [docs/ba/MANAGEMENT_BRIEF.md](../docs/ba/MANAGEMENT_BRIEF.md) · [docs/ba/PILOT_DESIGN.md](../docs/ba/PILOT_DESIGN.md) · [docs/ba/DECISION_LOG.md](../docs/ba/DECISION_LOG.md)

### PPI-R15 — Explain the decisions in a junior analyst walkthrough

As the portfolio author, I want a clear walkthrough so that I can explain what I built and defend the analytical choices in an interview.

**Traceability:** R-15 / UAT-15 · **Priority:** Medium (Should) · **Initial acceptance status:** To Do

**Reason:** Clear explanation improves reviewability but does not supersede data or native-application release gates.

Acceptance criteria:

1. The guide explains the business question, item-level grain, cohort choice and Sales recommendation in plain language.
2. The author can discuss three analytical choices and at least one limitation without reading code aloud.
3. Any practice walkthrough is labelled as practice and does not imply a hiring-manager interview or stakeholder sign-off occurred.

**Depends on:** PPI-R11, PPI-R12.

**Artifacts:** [README.md](../README.md) · [docs/LEARNING_GUIDE.md](../docs/LEARNING_GUIDE.md) · [docs/ba/MANAGEMENT_BRIEF.md](../docs/ba/MANAGEMENT_BRIEF.md)

## PPI-E04 — Deliver a reproducible portfolio

Package the SQL, workbooks, backlog and verification records so another analyst can reproduce and challenge the work.

### PPI-R12 — Reproduce the analytical tables in PostgreSQL

As a reviewing analyst, I want executable SQL and setup instructions so that I can rebuild the results without a paid service.

**Traceability:** R-12 / UAT-12 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Reproducibility demonstrates applied SQL and allows independent review.

Acceptance criteria:

1. The documented command runs the source transformation using PostgreSQL and produces the case, stage and event exports.
2. The run records runtime and input provenance, and the setup uses a dedicated project database without modifying unrelated objects.
3. Tested and untested operating systems are distinguished; credentials and absolute developer source paths are absent from published files.

**Depends on:** PPI-R01, PPI-R04, PPI-R05.

**Artifacts:** [docs/RELEASE_VALIDATION.md](../docs/RELEASE_VALIDATION.md) · [docs/DATA_DICTIONARY.md](../docs/DATA_DICTIONARY.md)

### PPI-R13 — Inspect the packaged Tableau workbook natively

As a recruiter reviewing the project, I want a self-contained editable dashboard so that I can inspect its findings without broken data paths.

**Traceability:** R-13 / UAT-13 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** XML validity alone cannot establish that a Tableau dashboard works or looks correct.

Acceptance criteria:

1. The packaged workbook contains its required extract data and passes package/schema checks.
2. A native Tableau opening test inspects all sheets and dashboards for data resolution, calculations, labels and layout.
3. The release record keeps native rendering, automated checks and any public publication status separate.

**Depends on:** PPI-R09, PPI-R12.

**Artifacts:** [tableau/Procurement_Process_Intelligence.twbx](../tableau/Procurement_Process_Intelligence.twbx) · [docs/TABLEAU_ACCEPTANCE.md](../docs/TABLEAU_ACCEPTANCE.md) · [docs/RELEASE_VALIDATION.md](../docs/RELEASE_VALIDATION.md)

### PPI-R16 — Validate the Excel analysis and scenario workbook

As a business reviewer, I want an editable spreadsheet extract with reconciliations and formulas so that I can check the analysis using familiar tools.

**Traceability:** R-16 / UAT-16 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** The spreadsheet adds inspectable business analysis and must remain practical without desktop-only paid features.

Acceptance criteria:

1. The workbook states its 15,182-case coverage index and 1,551-eligible-Sales-case scenario population and reconciles them to versioned analytical outputs.
2. Structured Excel Tables, formula-based summaries and a per-case scenario are present; 0%, 10% and 50% checks use the same cohort and show no formula errors.
3. Native Excel for web opening, Table filtering and recalculation are recorded separately from offline formula and file validation. Native PivotTable creation is an optional manual exercise and is not claimed as delivered.

**Depends on:** PPI-R12, PPI-R14.

**Artifacts:** [docs/ba/MEASUREMENT_CONTRACT.md](../docs/ba/MEASUREMENT_CONTRACT.md) · [docs/RELEASE_VALIDATION.md](../docs/RELEASE_VALIDATION.md) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv)

### PPI-R17 — Import and inspect the requirements backlog in Jira

As a business analyst, I want traceable work items with acceptance evidence so that delivery status can be reviewed against the requirements.

**Traceability:** R-17 / UAT-17 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** A prepared CSV demonstrates analysis artifacts; verified live use is a separate requirement for a claim of Jira implementation.

Acceptance criteria:

1. Local validation confirms 4 epics and 18 Task work items containing user stories, unique IDs, valid parents, requirements/UAT mappings and safe CSV round trips.
2. Actual Jira import creates the intended hierarchy once; real Jira keys and import results are recorded after checking the live board.
3. A documented workflow example preserves evidence for transitions; no fabricated completed work history, stakeholders or approvals is added.

**Depends on:** None.

**Artifacts:** [jira/README.md](../jira/README.md) · [jira/BACKLOG.md](../jira/BACKLOG.md) · [jira/validation.json](../jira/validation.json) · [docs/ba/UAT_PLAN.md](../docs/ba/UAT_PLAN.md)

### PPI-R18 — Reconcile SQL outputs and matching workbook selections

As an independent reviewer, I want cross-checks at record and aggregate level so that consistent-looking charts cannot conceal a data transformation error.

**Traceability:** R-18 / UAT-18 · **Priority:** High (Must) · **Initial acceptance status:** To Do

**Reason:** Cross-artifact consistency protects the recommendation during the tool migration.

Acceptance criteria:

1. SQL output counts, keys, flags and measures agree with independently established reference results under documented ordering and numeric rules.
2. Excel and Tableau checks use identical cases, selected stages and reduction fractions when comparing aggregates.
3. Unexpected differences fail validation and are preserved as defects until a recorded retest explains the resolution.

**Depends on:** PPI-R12, PPI-R13, PPI-R16.

**Artifacts:** [docs/RELEASE_VALIDATION.md](../docs/RELEASE_VALIDATION.md) · [data/processed/case_metrics.csv](../data/processed/case_metrics.csv) · [evidence/management-brief.json](../evidence/management-brief.json)
