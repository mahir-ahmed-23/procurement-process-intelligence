# Measurement contract

This document defines what the analysis means. The SQL implementation and [output dictionary](../DATA_DICTIONARY.md) define the exact implementation fields. If they disagree, the discrepancy must be resolved before a release is described as accepted.

## Population and grain

- Source: the official BPI Challenge 2019 CSV, 1,595,923 events and 251,734 purchase-order-item cases. Full-source counts and all four categories remain visible in [DATA_SOURCE.md](../DATA_SOURCE.md).
- Detailed analytical scope: `3-way match, invoice after GR`, containing 15,182 item cases and 319,233 events before eligibility rules.
- Case key: the original case ID. A case is neither a whole purchase order nor necessarily one invoice.
- Analytical case table: one row per scoped case, including cases excluded from the simple-flow duration cohort.
- Event detail: one row per source event for the selected scope. Identical timestamps do not establish a real-world ordering between events.

## Eligible simple-flow baseline

A case is eligible only when all of the following hold:

1. All its event timestamps parse successfully.
2. All its recorded events fall in the **project analysis window**, from `2018-01-01 00:00:00.000` inclusive to `2020-01-01 00:00:00.000` exclusive.
3. It contains exactly one of each required milestone: `Create Purchase Order Item`, `Record Goods Receipt`, `Record Invoice Receipt`, and `Clear Invoice`.
4. It contains none of the explicit change, reversal or additional financial-event markers listed below.
5. Its required milestones occur in nondecreasing timestamp order: creation ≤ goods receipt ≤ invoice receipt ≤ clearance.

Other event types may be present. Equal milestone timestamps are allowed and separately flagged. Zero elapsed time is a valid recorded difference for such ties; it is not evidence of instantaneous work.

The 2018–2019 window is a declared project policy, not the publisher's confirmed extraction boundary. An event outside it is a scope exception, not automatically an erroneous event. Excluding entire affected cases avoids making an apparently complete timeline by deleting inconvenient events. This policy can exclude legitimate earlier requisition activity and later transactions; the coverage report makes that tradeoff visible.

This is a **simple-flow, no-change baseline**. It intentionally excludes complex, incomplete, change/reversal-marked and additional-financial-event cases. Its duration distribution must not be described as the average performance of all procurement items or as evidence that removing changes would cause faster processing.

## Change, reversal and additional financial-event markers

These are explicit observed activity names, not proof of an error.

| Marker group | Included activity names |
| --- | --- |
| Change | `Change Quantity`; `Change Price`; `Change Approval for Purchase Order`; `Change Delivery Indicator`; `Change Storage Location`; `Change Currency`; `Change Final Invoice Indicator`; `Change payment term`; `Change Rejection Indicator` |
| Reversal or item-state change | `Cancel Invoice Receipt`; `Cancel Goods Receipt`; `Cancel Subsequent Invoice`; `Delete Purchase Order Item`; `Reactivate Purchase Order Item` |
| Other financial event | `Record Subsequent Invoice`; `Vendor creates debit memo` |

A case with repeated goods receipts or invoices is complex for this analysis. It is not automatically marked as rework. A subsequent invoice or debit memo is a separate financial-complexity signal, not automatically a reversal. A marker-free case is not proof that no unrecorded correction happened.

## Primary exclusion reason

Cases can have several conditions. Retain the individual counts/flags and assign one primary reason in this priority order for an additive coverage view:

1. Invalid timestamp.
2. Outside analysis window.
3. Missing required milestone.
4. Repeated required milestone.
5. Change or reversal marker.
6. Other financial event.
7. Out-of-order milestones.
8. Eligible.

Each case belongs to exactly one primary reason, so the reason counts sum to the scoped case count. Primary reason counts are not the total prevalence of a condition; overlapping flags answer that different question.

## Time measures

The CSV supplies timezone-free local timestamps. The project measures differences between those recorded values; it does not recover UTC time, business hours, staff effort or daylight-saving-adjusted elapsed time. One recorded day equals 86,400 seconds in the calculation.

| Measure | Calculation | Population |
| --- | --- | --- |
| Creation to goods receipt | Goods-receipt timestamp minus creation timestamp | Eligible simple-flow cases only |
| Goods receipt to invoice receipt | Invoice-receipt timestamp minus goods-receipt timestamp | Eligible simple-flow cases only |
| Invoice receipt to clearance | Clearance timestamp minus invoice-receipt timestamp | Eligible simple-flow cases only |
| Creation to clearance | Clearance timestamp minus creation timestamp | Eligible simple-flow cases only |
| Coverage | Eligible scoped cases ÷ all scoped cases | Scoped population |

Duration values for ineligible cases must be null/missing in the validated duration fields. Do not replace them with zero. The three stage durations should sum to creation-to-clearance duration for every eligible case, subject only to display rounding.

## Hypothetical improvement scenario

The Tableau and Excel scenarios let a reviewer select a stage and a reduction from **0% to 50%**, with **10% of the receipt-to-invoice interval** as the initial illustrative assumption. This is a sensitivity exercise, not a forecast, an agreed target or evidence of attainable improvement. The Excel workbook must state its extract population; any cross-tool comparison must use the same selected cases and assumptions.

For each selected eligible case:

`scenario_total_days = total_cycle_days - selected_stage_days × reduction_fraction`

Compute the median of those revised case totals. Do not subtract a percentage of a separately calculated stage median from the total median; the ordering of cases can change after the transformation. The scenario's mean assumed reduction is the mean of `selected_stage_days × reduction_fraction` within the same selected eligible cohort.

A zero reduction must reproduce baseline values. The selected spend area and stage must be clear. Ineligible cases remain outside the scenario and visible in coverage reporting. The range is an interface design choice, not a confidence interval. Every interval is still recorded calendar time; the scenario does not estimate labour hours, financial savings, the effect on complex cases or a causal effect of an operational change.

## Comparisons and interpretation

- Display each segment's eligible case count beside its statistic. A small segment is a prompt for caution, not a reason to hide it without explanation.
- A long invoice-to-clearance interval can reflect agreed payment terms. Call it an observed interval until operational context establishes an avoidable delay.
- Receipt/invoice gaps can reflect legitimate batch posting or partial transactions. The simple-flow restriction reduces ambiguity but does not prove a causal mechanism.
- Do not multiply an elapsed-time reduction by salary rates: recorded time is not paid working time.
- A missing milestone may reflect an incomplete observation window. It does not establish that an invoice was never paid.
- Preserve extreme observations in the auditable output. A dashboard zoom or display cap must be disclosed and must not change the underlying measure silently.
