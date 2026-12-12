# Validation records

| Area | Scope | Evidence |
| --- | --- | --- |
| Source | Full event and item counts, timestamps and identifiers | [Profile](../data/provenance/source_profile.json) and [independent reconciliation](../evidence/source-reconciliation.json) |
| PostgreSQL | Six exports, boundary cases, rollback and migration checks | [Execution records](../evidence/sql/README.md) |
| Excel | Extract reconciliation, scenario calculations and prior Excel web checks | [Workbook records](../evidence/excel/README.md) |
| Tableau Public | Four tabs, item lookup, filters and scenario values | [Observed results](TABLEAU_ACCEPTANCE.md) |
| Tableau Desktop | Package structure and negative tests. Desktop interaction remains unverified. | [Validator](../evidence/tableau-validation.json) |
| Jira | 22 work items, 54 criteria and 33 dependency links on 9 December 2026 | [Board evidence](../evidence/jira/README.md) |
| Process maps | Two editable flowcharts and SVG previews | [draw.io checks](../evidence/drawio-native-validation.json) |

[GitHub Actions](https://github.com/mahir-ahmed-23/procurement-process-intelligence/actions/workflows/quality.yml?query=branch%3Amain) tracks Linux, Windows, macOS and PostgreSQL checks. Local reproduction steps are in the [test guide](../tests/README.md).

The [acceptance plan](ba/UAT_PLAN.md) separates technical tests from business-user approval. The proposed pilot has no operational results.
