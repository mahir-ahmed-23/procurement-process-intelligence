# Requirements and traceability

Requirements describe the intended case-study deliverable. They were defined for this portfolio and have not been approved by a real purchasing organisation. **Must** requirements are release gates; **Should** requirements improve the portfolio but must not conceal a missing release gate.

## Business outcomes

| ID | Intended decision outcome | Observable evidence |
| --- | --- | --- |
| BO-01 | Decide whether the data supports a particular comparison. | Source reconciliation, explicit cohort and visible exclusions. |
| BO-02 | Select a purchasing segment for deeper investigation. | Recorded duration comparisons, sample sizes and inspectable cases. |
| BO-03 | Turn a supported finding into a testable process proposal. | Reference/proposed diagrams, recommendation and pilot evaluation plan. |
| BO-04 | Allow a reviewer to reproduce and challenge the analysis. | Editable analytical artifacts, measure definitions and validation records. |

## Functional and data requirements

| ID | Priority | Requirement and acceptance criterion | Outcome | Verification |
| --- | --- | --- | --- | --- |
| R-01 | Must | Identify the public source, download location, licence and input checksum. Reconcile parsed source events and distinct item cases against the published totals; explain any discrepancy before analysis. | BO-01, BO-04 | UAT-01 |
| R-02 | Must | Preserve source case IDs as text. Produce one case-level row per purchase-order item; never merge items sharing a purchase document. Label case and order counts distinctly. | BO-01 | UAT-02 |
| R-03 | Must | Preserve the full-source population context and count each process category. Within the selected category, retain complex, incomplete and ordering-exception cases in coverage reporting. | BO-01 | UAT-03 |
| R-04 | Must | Publish deterministic simple-flow eligibility rules. A reviewer must be able to reproduce a case's eligibility from its event counts and timestamps. Exclusions must be visible and must reconcile to the scoped population. | BO-01, BO-04 | UAT-04 |
| R-05 | Must | Calculate eligible milestone durations from parsed timestamps using documented timestamp semantics and a calendar-time unit. Explicitly disclose that the CSV has no timezone offset. Missing milestones must not become zero durations; negative intervals must remain identifiable and be excluded from valid-duration measures. | BO-01, BO-02 | UAT-05 |
| R-06 | Must | Distinguish repeated activities, change/reversal signals and confirmed rework. No observed repetition may be automatically labelled a process failure or misconduct. | BO-01, BO-02 | UAT-06 |
| R-07 | Must | Present segment comparisons with eligible case counts and defined statistics. Display enough cohort context for the reviewer to recognise that simple cases do not represent every purchasing item. | BO-02 | UAT-07 |
| R-08 | Must | Allow an individual case to be examined with its recorded event sequence, timestamps and eligibility context. Resolve equal timestamps using a documented stable rule; do not imply a known business order where timestamps are tied. | BO-02, BO-04 | UAT-08 |
| R-09 | Must | Tableau filters must have defined scope, clear labels and a reset path. The selected population and displayed counts must agree; an empty result must not resemble a zero-duration finding. | BO-02 | UAT-09 |
| R-10 | Must | Deliver reference and proposed process maps as editable draw.io files with readable previews. Label the reference model and proposed controls honestly. Do not show a complete approval workflow. | BO-03 | UAT-10 |
| R-11 | Must | Tie each recommendation to evidence, an alternative explanation and a proposed measurement approach. Separate observations, assumptions and proposed actions; do not claim real currency savings or a realised improvement. | BO-03 | UAT-11 |
| R-12 | Must | Provide executable PostgreSQL SQL and a documented way to reproduce its analytical tables from the public source. Record the tested runtime and input/output provenance. Do not require a paid database service. | BO-04 | UAT-12 |
| R-13 | Must | Package an editable Tableau workbook with the required data or clear data-location instructions. Record whether it has been opened and inspected in Tableau; XML validation alone cannot satisfy native application acceptance. | BO-04 | UAT-13 |
| R-14 | Must | Provide an explicitly hypothetical stage-reduction scenario for eligible cases. Apply the selected 0–50% reduction to each case's chosen stage before aggregating revised total durations. Show the assumption and cohort; a 0% reduction must reproduce baseline results. Native control behaviour and offline formula checks have separate acceptance statuses. | BO-02, BO-03 | UAT-14 |
| R-15 | Should | Explain the project in language suitable for a junior analyst interview, including the business problem, three analytical choices and one limitation. | BO-03, BO-04 | UAT-15 |
| R-16 | Must | Deliver an editable Excel workbook with a named extract population, structured Tables, source reconciliation, formula-based summaries and an explicitly hypothetical per-case scenario. Native Excel opening, table filtering and recalculation must be recorded separately from file and formula checks. Native PivotTable creation is an optional manual learning exercise, not a delivered or passed requirement. | BO-01, BO-02, BO-04 | UAT-16 |
| R-17 | Must | Deliver a Jira-compatible backlog with clear user stories, measurable criteria, justified priorities and requirement/UAT links. Validate CSV and hierarchy locally; record actual Jira creation and board inspection separately. Do not fabricate Jira keys, stakeholder approvals or completed work history. | BO-03, BO-04 | UAT-17 |
| R-18 | Must | Reconcile the SQL exports with independently established reference results and compare Excel/Tableau statistics using the same cohort and scenario assumptions. Explain differences in floating-point representation and row order; an actual value discrepancy must fail validation. | BO-01, BO-04 | UAT-18 |

## Non-functional requirements

| ID | Requirement | Acceptance condition |
| --- | --- | --- |
| NFR-01 | No paid dependency | PostgreSQL, Excel for web, Tableau Public, Jira Free and supporting local tools are sufficient for the documented scope; no paid API key, advanced Jira hierarchy or trial-only feature is required. |
| NFR-02 | Mac compatibility | Setup guidance distinguishes Apple Silicon from Intel and identifies tested versus untested operating systems. Linux execution evidence does not imply a Mac test. |
| NFR-03 | Reproducible delivery | Setup instructions, file paths and transformations are documented. Secrets and machine-specific absolute source paths are absent from published artifacts. |
| NFR-04 | Public-data suitability | Published source and derived data follow the source licence and attribution requirements; no TELUS, support-ticket or personal business data is included. |
| NFR-05 | Honest validation | Automated checks, visual inspection, native application checks and business-user acceptance have separate statuses. |
| NFR-06 | Accessible interpretation | Charts and diagrams use readable labels, units and titles; meaning is not carried by colour alone. |

## Traceability use

Read the relevant UAT case in [UAT_PLAN.md](UAT_PLAN.md), inspect the referenced output and record actual results in the release validation record. A requirement row is a commitment, not proof of completion. If a release does not satisfy a Must requirement, identify that limitation explicitly rather than silently marking the whole project accepted.

Each functional requirement maps one-to-one to a live Jira Task containing a user story: `R-01` maps to portfolio reference `PPI-R01`, through `R-18` / `PPI-R18`. These portfolio identifiers are distinct from actual Jira keys, recorded in the [live mapping](../../jira/LIVE_BACKLOG.md). The [readable backlog](../../jira/BACKLOG.md) contains the user stories, criteria, rationale, dependencies and artifact paths. Complete API verification and representative visual acceptance are recorded separately in the [native evidence](../../evidence/jira/README.md). UAT-17 technical acceptance is complete; this does not constitute business-user sign-off.
