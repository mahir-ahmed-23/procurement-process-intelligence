# Management brief

**Decision:** prioritise a case review of the **Sales** spend area's goods-receipt-to-invoice interval before designing an operational pilot. Investigate Logistics separately because the simple-flow cohort covers very little of that segment.

This is a recommendation from an independent historical case study, not an approved client decision or implemented improvement.

## What the analysis supports

The full public log contains **251,734 purchase-order items**. The selected invoice-after-goods-receipt category contains **15,182 items**. Of these, **5,984 (39.42%)** meet the strict simple-flow, no-change baseline. The other **9,198 (60.58%)** remain visible in the coverage analysis. Baseline findings do not represent all purchasing items.

| Primary outcome | Scoped items |
| --- | ---: |
| Eligible baseline | 5,984 |
| Missing required milestone | 5,508 |
| Repeated required milestone | 2,393 |
| Change or reversal marker | 1,245 |
| Event outside the project analysis window | 52 |
| **Total** | **15,182** |

These are mutually exclusive primary outcomes. Conditions overlap: for example, **4,721** scoped cases have repeated milestones, although only **2,393** receive that primary label. Missing events do not prove non-payment, and repeated events do not prove rework.

Across eligible cases, median recorded intervals are **8.09 days** from creation to goods receipt, **21.86 days** from goods receipt to invoice receipt, and **28.48 days** from invoice receipt to clearance. Median creation-to-clearance time is **76.08 days**. Stage medians need not add to the median total.

## Why Sales is the first review candidate

| Spend area | Eligible / scoped items | Coverage | Median receipt → invoice |
| --- | ---: | ---: | ---: |
| Logistics | 179 / 4,602 | 3.89% | 42.54 days |
| **Sales** | **1,551 / 2,610** | **59.43%** | **29.03 days** |
| Packaging | 2,694 / 4,332 | 62.19% | 20.82 days |

Logistics has the longest receipt-to-invoice median among spend areas with at least 30 eligible cases. However, **96.11% of Logistics items are outside this simple baseline**. Its eligible median creation-to-receipt interval is zero recorded days, which also warrants checking how events are posted. A segment-wide process change would be premature.

Sales provides a larger starting sample with substantially broader coverage within the selected category, spanning **46 anonymised vendors**. Higher coverage does not eliminate selection bias. Its receipt-to-invoice interval is a useful investigation target; the result does not establish avoidable delay, a supplier cause or a causal difference from Packaging. The minimum of 30 cases is an exploratory screening rule, not a statistical significance guarantee.

## Proposed next action

Have the purchasing and accounts-payable owners review typical and long-interval Sales cases, plus excluded Sales cases. Check service schedules, invoice timing, posting practices and missing records. All eligible Sales cases are associated with one anonymised company, so the finding must not be generalised across organisations.

If that review confirms a recurring handling problem, pilot an exception-review queue with a named owner and documented entry rule. Preserve the **29.03-day median** and **62.18-day 90th percentile** as historical reference values, then establish a fresh operational baseline before rollout. Track coverage, unresolved cases and review workload alongside the chosen interval. Continue, revise or stop according to agreed criteria. See the [pilot design](PILOT_DESIGN.md).

**No savings or achieved reduction is claimed.** The log cannot establish causal effects, working time or actual monetary benefit. Its timezone-free timestamps measure recorded calendar differences, and its values were anonymised.

## Evidence and reproduction

The calculations use the [case metrics](../../data/processed/case_metrics.csv), the [source profile](../../data/provenance/source_profile.json) and the [measurement contract](MEASUREMENT_CONTRACT.md). Exact supporting statistics and the input checksum are in [management-brief.json](../../evidence/management-brief.json). Rebuild that summary with `node docs/ba/build-brief-evidence.mjs`; it summarises the analytical output and does not replace the PostgreSQL source transformation. The [release validation record](../RELEASE_VALIDATION.md) identifies which pipeline and native-application checks have actually run.
