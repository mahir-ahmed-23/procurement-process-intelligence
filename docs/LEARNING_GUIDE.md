# From a purchase-order item to a scenario

In [Tableau](TABLEAU_USER_GUIDE.md), open **04 Item history** and enter `2000000106_00001`. This Sales item has 20 events and one occurrence of each required milestone.

| Milestone | Recorded time | Days since previous milestone |
| --- | --- | ---: |
| Item created | 30 Jan 2018, 07:26 | — |
| Goods received | 30 Jan 2018, 14:13 | 0.28 |
| Invoice recorded | 31 Jan 2018, 11:56 | 0.90 |
| Invoice cleared | 8 Mar 2018, 13:23 | 36.06 |

The full cycle took **37.25 days**. A 10% reduction in the 21 hours and 43 minutes between receipt and invoice would shorten it to **37.16 days**. Calculations use the unrounded timestamps.

Applying that change to all 1,551 eligible Sales items and taking the new median gives **51.91 days**, down from 55.44. The median can move to a different item.

For comparison, `4507000252_00130` has two goods receipts and no clearance. It counts toward coverage. Its cycle duration stays blank because the log lacks an end time.

[Eligibility rules](ba/MEASUREMENT_CONTRACT.md) · [Sales recommendation](ba/MANAGEMENT_BRIEF.md)
