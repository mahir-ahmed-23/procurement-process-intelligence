# Proposed improvement pilot

**Status: design proposal; no pilot has been conducted.** The analysis supports a structured investigation of recorded delays. It cannot establish the operational cause or a realised benefit.

The [management brief](MANAGEMENT_BRIEF.md) nominates the Sales spend area for initial case review and explains the evidence and coverage limits. The operational decision gate below must be satisfied before that candidate becomes a pilot.

## Decision gate

Before changing an operational process, a purchasing lead and accounts-payable lead would review a small sample of the cases behind the selected finding. The sample should cover typical and unusually long intervals, more than one vendor, and relevant complex/excluded cases. Confirm whether the pattern reflects payment terms, expected service schedules, posting practices, missing source records or avoidable handling delay.

If the explanation is contractual timing or an observation artefact, revise the interpretation. If the team confirms a recurring handling problem, define a bounded pilot for that problem. This gate prevents a dashboard ranking from being treated as an instruction to automate payment or blame a supplier.

## Options to consider

| Option | When it is appropriate | Effort and tradeoff |
| --- | --- | --- |
| Continue existing process with a documented baseline | No actionable cause is confirmed, or evidence is insufficient. | Low implementation effort; no assumed process benefit. |
| Add a recurring exception-review queue with clear ownership | A recurring and actionable handoff/recording issue is confirmed. | Requires review time and an owner; measure the queue burden and false positives. |
| Change a specific handoff or validation rule | Case review identifies a consistent process step that can be changed safely. | Requires operational agreement, testing and a rollback plan. |
| Automate a payment or receipt decision | Only after transaction matching, controls and responsibilities are independently validated. | Larger control risk; the current item-level event analysis is insufficient evidence to approve it. |

The first implementable proposal is a **review queue pilot**, conditional on the case-review gate. The queue would contain item IDs, the observed condition, relevant timestamps, owner, review outcome and next action. An observed long interval alone would not trigger payment or cancellation.

## Pilot specification

| Element | Proposed design |
| --- | --- |
| Scope | One agreed purchasing segment and one confirmed operational issue. |
| Owner | Named process owner to be assigned by the organisation; the portfolio does not invent an approver. |
| Entry rule | A documented threshold or event condition validated against baseline cases. Threshold selection follows operational review, not an arbitrary “industry standard”. |
| Comparison | Comparable non-pilot cases over the same period where feasible; document differences in case mix and seasonality. |
| Duration | Long enough to observe the chosen milestone, based on the baseline interval distribution; a fixed short period could censor slower cases. |
| Primary outcome | The specific recorded interval associated with the confirmed issue, using unchanged definitions. |
| Guardrails | Missing/repeated milestone rates, cancellation/reversal patterns, review workload and unresolved cases. |
| Evidence | Before/after eligible counts, coverage, interval distributions, case mix and case-review findings. |
| Decision | Continue, revise or stop according to criteria agreed before the pilot. |

## Measurement rules

1. Freeze eligibility rules and the chosen metric before evaluating results. Report any necessary rule change separately.
2. Retain incomplete cases in coverage reporting; do not improve the reported median by removing unfinished cases.
3. Measure analyst and process-owner review effort directly if a cost estimate is needed. Do not infer labour time from event gaps.
4. Use a comparison group or staged rollout where practical. A simple before/after difference alone does not establish causality.
5. Report implementation cost and adverse effects alongside any improvement. The public log contains no verified implementation budget or current labour rates.
6. Document who reviewed the results and what evidence justified the rollout decision. This portfolio contains no such approval.

## Evidence required for a savings claim

Actual financial benefit would need verified currency values, incremental implementation and operating costs, a defensible causal estimate and validation by the organisation. The anonymised dataset and this proposed pilot design do not provide those inputs. This project therefore makes no realised savings or ROI claim.
