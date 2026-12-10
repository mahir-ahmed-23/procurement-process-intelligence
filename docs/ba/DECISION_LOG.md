# Analytical and delivery decisions

These decisions were made for the portfolio, not approved by a client. This log explains the chosen approach and what would justify revisiting it. The [release validation record](../RELEASE_VALIDATION.md) holds execution results.

| ID | Decision | Reason and alternative considered | Consequence / revisit condition |
| --- | --- | --- | --- |
| D-01 | Use the public BPI Challenge 2019 event log. | A documented event history supports procurement process analysis without private business data. Synthetic records alone would offer less opportunity to question real complexity. | Retain the licence, source hash and anonymisation limits; do not describe the historical log as a current operational benchmark. |
| D-02 | Use the purchase-order item as the analytical case. | That is the source case grain. Grouping by a whole order would combine distinct item histories. | Preserve case IDs as text and label order counts separately. |
| D-03 | Analyse the invoice-after-goods-receipt category in detail. | Its expected milestone sequence supports an interpretable interval analysis. Combining all four process categories would mix distinct rules. | Preserve full-source category context; findings apply only to the stated scope. |
| D-04 | Use a strict simple-flow, no-change baseline and expose exclusions. | Exactly one of each required milestone avoids inventing transaction matching. Taking first/last events in complex cases would imply unsupported relationships. | Only 39.42% of scoped items are eligible; reconsider a broader model only when transaction matching and context can be justified. |
| D-05 | Use recorded calendar-time differences. | The CSV has no timezone offsets, business calendars or staff-effort records. | Do not infer labour hours or DST-adjusted elapsed time. |
| D-06 | Nominate Sales for case review; investigate Logistics separately. | Sales has a substantial eligible sample and 59.43% coverage. Logistics' 3.89% coverage makes its long eligible median a weak basis for a segment-wide intervention. | The recommendation can change after operational case review; no avoidable-delay cause has been confirmed. |
| D-07 | Apply scenario reductions per case before aggregation. | A median of revised totals is not generally the total median minus a percentage of the stage median. | Reconcile matched case selections across tools; keep assumptions visible and test zero reduction. |
| D-08 | Use PostgreSQL, Excel, Tableau and Jira for the revised portfolio. | The user prioritised recognised BA/Data Analyst tools, a Mac-only setup and no paid subscriptions. | SQL replaces the previous analytical workflow. The migration must preserve the measurement contract and pass record-level comparison. |
| D-09 | Deliver structured Excel Tables and formula summaries; make native PivotTable creation an optional exercise. | The available workbook authoring/export route cannot reliably preserve native PivotTables. A labelled formula summary is verifiable and must not be represented as a PivotTable. | This explicitly revises the earlier PivotTable deliverable. Native Excel opening/recalculation still requires a recorded check; optional PivotTable practice is separate. |
| D-10 | Create the procurement acceptance backlog in the existing personal KAN project, using Epic → Task. | The user delegated the destination choice. KAN supports Tasks; the requirements retain their user-story content. Four epics and a shared procurement label keep the work identifiable without altering unrelated starter items. | Created through the connected Atlassian API, with real keys and verification in the [live record](../../jira/LIVE_BACKLOG.md). Initial statuses are To Do; only an actual review may advance them. Keep API checks, rendered UI acceptance and stakeholder sign-off distinct. No historical transitions are reconstructed. |

## Questions requiring operational evidence

| Question | Why it matters | Proposed source |
| --- | --- | --- |
| What causes typical and long Sales receipt-to-invoice gaps? | Posting schedules or service arrangements may explain the observed interval. | Purchasing and accounts-payable case review, including source documents. |
| Do the excluded Sales cases have different business characteristics? | The simple-flow sample may not represent the remaining segment. | Review of missing/repeated/change-marked cases. |
| Which timestamp records a business event versus a later system entry? | A reporting delay may not be a physical handoff delay. | System owner and event-logging specification. |
| What defines an actionable exception and who owns it? | The public log cannot justify a production threshold or accountable owner. | Process-owner agreement before the proposed pilot. |
| What is the actual review effort and implementation cost? | Recorded calendar gaps cannot be converted into salary savings. | Direct effort measurement and verified cost inputs. |

No interview answers or stakeholder decisions are fabricated. These remain discovery questions for a hypothetical operational engagement.
