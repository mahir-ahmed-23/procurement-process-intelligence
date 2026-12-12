# Analytical decisions

| Decision | Reason | Revisit when |
| --- | --- | --- |
| Track each purchase-order item by its original ID | Items on one document can follow different paths. | Invoice-level matching becomes available. |
| Analyse three-way matching with invoices after receipt | Other categories follow different milestone sequences. | A separate baseline exists for each category. |
| Keep the full item history | Removing individual events can conceal incomplete cases. | The publisher clarifies extraction boundaries. |
| Require one of each milestone in order | Multiple receipts can reflect valid partial deliveries. | Matching keys can pair each receipt and invoice. |
| Assign one primary exclusion and retain all flags | Counts reconcile without hiding overlaps. | A new exception changes the priority order. |
| Report coverage with every comparison | Sparse segments can have extreme medians. | Current data supports a broader comparison. |
| Apply scenario changes to individual items | Shortening one interval can change which item sits at the median. | Operational evidence supports a different assumption. |

[Measurement rules](MEASUREMENT_CONTRACT.md) · [Worked example](../LEARNING_GUIDE.md)
