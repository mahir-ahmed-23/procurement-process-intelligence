# Which purchases warrant closer review?

**Start with Sales.** Purchasing and accounts payable should investigate the gap between receiving goods and recording invoices. In Sales, the median gap was **29.03 days**. The longest 10% of eligible items took about **62 days or more**.

## Why Sales?

| Spend area | Eligible / scoped items | Coverage | Median receipt to invoice |
| --- | ---: | ---: | ---: |
| Logistics | 179 / 4,602 | 3.89% | 42.54 days |
| **Sales** | **1,551 / 2,610** | **59.43%** | **29.03 days** |
| Packaging | 2,694 / 4,332 | 62.19% | 20.82 days |

Logistics has the longest median among areas with at least 30 eligible items, but its sample excludes 96% of items. Its median time from order creation to receipt is zero days. Check posting practices before drawing conclusions about that segment.

Sales offers a larger sample across 46 vendors. All eligible items come from one company, and 1,059 Sales items fall outside the [baseline](MEASUREMENT_CONTRACT.md).

## Next decision

Compare typical, slow and excluded Sales items against service schedules, invoice dates and batch postings. If the same avoidable issue recurs in current records, [pilot a review queue](PILOT_DESIGN.md). The historical log alone cannot establish the cause or cost of the gap.

[Supporting figures and input checksum](../../evidence/management-brief.json) · [Source data](../DATA_SOURCE.md) · [Process maps](../../diagrams/README.md)

Recalculate the figures from the case export with `node docs/ba/build-brief-evidence.mjs`.
