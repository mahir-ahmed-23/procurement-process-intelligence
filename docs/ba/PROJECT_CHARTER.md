# Project charter

**Procurement Process Intelligence & Improvement**
Independent portfolio case study · Business analysis and data analysis · 9 December 2026

## Decision to support

Where should a purchasing operations team investigate delays first, and what evidence would justify a controlled improvement pilot?

The project analyses the public BPI Challenge 2019 purchase-to-pay event log. The business problem is a decision exercise based on published process context. No stakeholder interviews, client engagement or implemented business change are claimed.

## Intended users and decisions

These are proposed roles for the case study, not people interviewed for this project.

| Proposed role | Decision supported |
| --- | --- |
| Purchasing operations lead | Select a process segment for investigation and define a pilot. |
| Accounts payable lead | Review the recorded receipt, invoice and clearance sequence with operational context. |
| Data analyst | Reproduce the measures, validate exclusions and explain uncertainty. |
| Business analyst | Translate a finding into a scoped requirement, acceptance criterion and evaluation plan. |

## Scope

The population overview covers the source log and its four process categories. Detailed duration comparisons focus on the category **3-way matching, invoice after goods receipt**. An explicitly defined simple-flow cohort allows interpretable milestone comparisons. Complex cases, repeated receipts and invoices, missing milestones and ordering exceptions remain visible in population and eligibility reporting.

One analytical case is a **purchase-order item**, identified by the source case ID. An order can contain multiple items. Counts of cases must never be labelled counts of purchase orders.

In scope:

- Reusable PostgreSQL data preparation, validation and analytical outputs, with readable SQL and reproducible exports.
- An Excel workbook with structured Tables, formula-based reconciliation and an explicitly hypothetical improvement scenario using a documented extract. Creating a native PivotTable is a separate optional learning exercise.
- Tableau views of population coverage, milestone durations, segments and individual cases.
- An explicitly hypothetical stage-reduction scenario for eligible cases, with visible assumptions.
- Clear measure definitions, cohort criteria and limitations.
- A reference process map and a separately labelled proposed monitoring process.
- Requirements, acceptance criteria, a UAT plan, a Jira import backlog and an evidence-based decision memo.

Out of scope:

- Complete approval-workflow analysis: the full purchase-order and invoice approval workflows are not provided in the source.
- Payment-to-invoice matching for complex items without reliable matching identifiers.
- Fraud findings, employee productivity scoring or supplier performance conclusions based on elapsed time alone.
- Actual currency savings, causal effect estimates or claims of implemented improvement.
- Paid subscriptions, production deployment or access to private company systems.

## Working approach

1. Establish source provenance, parsing rules and reconciliation totals.
2. Preserve population visibility while selecting an interpretable duration cohort.
3. Compare recorded durations and event patterns; inspect cases behind a candidate finding.
4. Propose a small operational pilot with explicit assumptions and success measures.
5. Package reproducible outputs and document what has and has not been tested.

## Acceptance gates

| Gate | Evidence needed |
| --- | --- |
| Data integrity | Source hash; source totals reconciled; invalid or ambiguous records accounted for. |
| Analytical integrity | Documented item-level grain, eligibility logic, denominator and time units; no negative duration silently clamped to zero. |
| Reproducibility | Readable SQL, input instructions and recorded PostgreSQL execution evidence; checks compare exports with independently established reference results. |
| Reviewability | Editable Tableau and Excel workbooks, process diagrams and a Jira-ready backlog; understandable README and data dictionary. |
| Decision quality | Recommendation tied to observed evidence, alternatives, limitations and a proposed evaluation method. |
| Honest release | Checks distinguish programmatic validation, native application testing and manual user review. |

## Tools and deliverables

PostgreSQL performs the source transformations and business queries. Excel provides an inspectable spreadsheet analysis of a documented subset. Tableau presents the population, findings and case histories. Jira tracks the requirements and their acceptance work; its prepared CSV is not evidence that a Jira site has been configured. GitHub is the intended portfolio destination. The process diagrams remain supporting editable artifacts.

The public-data analytical build and the proposed operational pilot have separate boundaries. Finishing the portfolio does not mean that an organisation has approved or implemented the proposed review queue.

## Main risks and responses

| Risk | Response |
| --- | --- |
| Selection bias from analysing simpler cases | Show the full population, eligibility counts and excluded groups beside simple-cohort results. |
| Legitimate partial transactions labelled rework | Describe repeated activities as event patterns; investigate change/reversal events separately. |
| Event gaps mistaken for staff effort or avoidable delay | Use calendar elapsed time; avoid labour-cost calculations. |
| Historical data treated as a current benchmark | Identify the source period and describe findings as a historical case study. |
| Public dashboard contains inappropriate data | Use only the public anonymised source and documented derived fields. |
| Proposed improvement presented as a proven result | Label scenario assumptions and pilot targets; separate measured baseline from expected effect. |

## Source context

[BPI Challenge 2019 process and data description](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/) and [dataset DOI](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1). Consult the project data-source record for the downloaded file, licence and checksum.
