# Eligibility and timing rules

A case is one purchase-order item. The selected category, `3-way match, invoice after GR`, contains **15,182 items and 319,233 events**. All items remain in the coverage denominator. Only 5,984 qualify for duration comparisons.

## Eligible items

- Every timestamp must parse and fall within the project window, `2018-01-01 ≤ time < 2020-01-01`. The rule applies to the entire history, including activities before item creation.
- Each of these milestones must occur exactly once, in order of recorded time.
  1. `Create Purchase Order Item`
  2. `Record Goods Receipt`
  3. `Record Invoice Receipt`
  4. `Clear Invoice`
- The item must have none of the markers below. Other activities are allowed.

| Marker group | Included activity names |
| --- | --- |
| Change | `Change Quantity`, `Change Price`, `Change Approval for Purchase Order`, `Change Delivery Indicator`, `Change Storage Location`, `Change Currency`, `Change Final Invoice Indicator`, `Change payment term`, `Change Rejection Indicator` |
| Reversal or item-state change | `Cancel Invoice Receipt`, `Cancel Goods Receipt`, `Cancel Subsequent Invoice`, `Delete Purchase Order Item`, `Reactivate Purchase Order Item` |
| Other financial event | `Record Subsequent Invoice`, `Vendor creates debit memo` |

Tied timestamps count as zero elapsed days and carry a flag. The event key gives a stable display order. It cannot resolve which event happened first.

## Coverage and exclusions

Each item receives the first matching outcome below. Separate flags preserve overlapping conditions.

| Priority | Outcome | Items |
| ---: | --- | ---: |
| 1 | Invalid timestamp | 0 |
| 2 | Outside the analysis window | 52 |
| 3 | Missing milestone | 5,508 |
| 4 | Repeated milestone | 2,393 |
| 5 | Change or reversal | 1,245 |
| 6 | Other financial event | 0 |
| 7 | Milestones out of order | 0 |
| 8 | Eligible | 5,984 |

For example, 4,721 items have a repeated milestone, but only 2,393 receive that primary exclusion. Partial shipments may explain repeated receipts. A missing clearance may reflect the observation window.

## Measures

**Coverage** divides eligible items by all scoped items in the selected area. Across all areas it is 39.42%.

**Duration** is the difference between recorded timestamps divided by 86,400 seconds per day. The CSV supplies no time zone. Each eligible item's three consecutive intervals sum to its full creation-to-clearance cycle before rounding. Segment medians need not add up. Excluded items have null durations.

**Scenario** reduces one interval by 0–50% for each eligible item. The default is a 10% reduction from goods receipt to invoice receipt.

`revised cycle = recorded cycle − selected interval × reduction rate`

Report the median of revised cycles and the mean time removed per item. A zero rate returns the original median. A long interval may reflect payment terms or batch posting. The model estimates neither labour savings nor financial returns.

[Worked example](../LEARNING_GUIDE.md) · [Field definitions](../DATA_DICTIONARY.md) · [SQL](../../sql/02_transform.sql)
