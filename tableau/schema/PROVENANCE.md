# Tableau schema provenance

`twb_2026.2.0.xsd` is an unmodified copy of Tableau's official workbook schema:

- Source: https://github.com/tableau/tableau-document-schemas/blob/main/schemas/2026_2/twb_2026.2.0.xsd
- Publisher: Salesforce / Tableau.
- Schema release: Tableau 2026.2; published June 15, 2026.
- Retrieved: December 9, 2026.
- SHA-256: `ff330e7df790e1479c75fe364a610202aafa2d691872f77bc7c991aed0b3a733`.
- License: Apache License 2.0; the upstream license is included as `LICENSE.txt`.

The workbook generator is original project code. Native XML structures were checked against Tableau's schema and official examples in https://github.com/tableau/tableau-plugin/tree/main/src/plugin/skills/tableau-workbook-authoring/resources/examples . No sample data, dashboard design, credentials or workbook content from those examples is distributed here.

The Java validator resolves the two intentionally location-less schema imports locally: the open `user` extension-attribute group and the standard XML attributes. This follows the approach described in Tableau's official `validate_workbook.py`; the schema itself is unchanged. External DTDs and network schema retrieval are disabled.

An XSD pass proves syntactic conformance only. Tableau expressly distinguishes syntactic validation from loading and evaluation in a Tableau product. See https://github.com/tableau/tableau-document-schemas#validating-a-twb .
