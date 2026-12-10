# Tableau workbook

Open **Procurement_Process_Intelligence.twbx** in free **Tableau Desktop Public Edition 2026.2 or newer**. The package includes its three public-data CSV sources.

Four dashboards cover purchasing cohort coverage, interval comparisons, assumption-based scenarios, and the complete recorded event history for a selected item.

- [User guide and publishing steps](../docs/TABLEAU_USER_GUIDE.md)
- [Native Tableau acceptance record](../docs/TABLEAU_ACCEPTANCE.md)
- [Automated validation evidence](../evidence/tableau-validation.json)
- [Build manifest](build-manifest.json)

The workbook is authored as native XML and structurally validated. **It has not yet been opened or rendered in Tableau, and it has not been published.** The acceptance record distinguishes these remaining checks from the automated checks.

`scripts/build-workbook.mjs` packages the PostgreSQL outputs reproducibly. It does not perform the project's data preparation. `scripts/ValidateWorkbook.java` checks the official schema, field references, controls, layout bounds and packaged file contents without paid services.

The unpackaged `.twb` is readable source for Git review. Before opening or validating it from a fresh clone, run `npm run data:prepare` and `npm run tableau:prepare` from the repository root. The first command restores the compressed event-detail export and verifies its exact native SQL checksum; the second stages the local CSV connections without modifying the committed workbook. The standalone `.twbx` already includes those data and is the file to open for normal use.
