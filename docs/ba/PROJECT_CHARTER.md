# Procurement review

## Decision

Which spend area should purchasing and accounts payable investigate first, and what evidence would justify a pilot?

| Objective | Evidence |
| --- | --- |
| BO-01 Establish a comparable population | [Source reconciliation](../DATA_SOURCE.md) and [eligibility rules](MEASUREMENT_CONTRACT.md) |
| BO-02 Select a spend area | [Interval comparison](MANAGEMENT_BRIEF.md) and [item histories](../TABLEAU_USER_GUIDE.md) |
| BO-03 Define an intervention | [Process maps](../../diagrams/README.md) and [pilot criteria](PILOT_DESIGN.md) |
| BO-04 Reproduce the analysis | [PostgreSQL pipeline](../../sql/README.md) and [validation records](../RELEASE_VALIDATION.md) |

The BPI Challenge 2019 log records purchase-order items. The analysis covers three-way matching where the invoice follows goods receipt. Missing approval history and anonymised monetary values rule out a full approval audit or a savings estimate.

[Requirements and tests](REQUIREMENTS_TRACEABILITY.md) · [Analytical decisions](DECISION_LOG.md)
