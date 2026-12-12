# Procurement Process Intelligence

Personal project by [Mahir Ahmed](https://github.com/mahir-ahmed-23) · PostgreSQL · Excel · Tableau · Jira

[**Tableau dashboard**](https://public.tableau.com/app/profile/mahir.ahmed6446/viz/ProcurementProcessIntelligenceBPI2019/01Purchasingoverview) · [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx) · [Management brief](docs/ba/MANAGEMENT_BRIEF.md)

## Where should purchasing investigate invoice delays?

**Start with Sales.** The median gap between receiving goods and recording an invoice was 29 days. Logistics took longer, but fewer than 4% of its items qualified for comparison.

| Spend area | Eligible items / in scope | Coverage | Median gap |
| --- | ---: | ---: | ---: |
| Logistics | 179 / 4,602 | 3.89% | 42.54 days |
| **Sales** | **1,551 / 2,610** | **59.43%** | **29.03 days** |
| Packaging | 2,694 / 4,332 | 62.19% | 20.82 days |

Across all spend areas, 5,984 of 15,182 items met the [comparison rules](docs/ba/MEASUREMENT_CONTRACT.md). All eligible Sales items came from one company.

Shortening the receipt-to-invoice interval by 10% in the Sales simulation cuts the median time from order creation to invoice clearance from **55.44 to 51.91 days**. A [pilot](docs/ba/PILOT_DESIGN.md) would test whether that change is feasible.

[SQL](sql/README.md) · [Process maps](diagrams/README.md) · [Requirements](docs/ba/REQUIREMENTS_TRACEABILITY.md) · [Jira](jira/README.md) · [Reproduce](START_HERE.md)

Data adapted from B. F. van Dongen, [BPI Challenge 2019](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Source details](docs/DATA_SOURCE.md) · [MIT licence](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
