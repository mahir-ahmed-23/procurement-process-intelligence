# Explore the purchasing analysis in Tableau

## What is delivered

`tableau/Procurement_Process_Intelligence.twbx` is a portable, editable Tableau packaged workbook. It contains the workbook definition and three PostgreSQL-produced CSV tables. The unpackaged `.twb` is included for inspection and version control; its local `Data/` directory is generated when needed instead of duplicating the source tables in Git.

The workbook targets **Tableau 2026.2 or newer**. It is authored as native Tableau XML and checked against Tableau's official schema. Structural validation is **not** proof that Tableau has loaded, evaluated or rendered it. Check `evidence/tableau-validation.json` and the acceptance record before describing the dashboard as tested or published.

## Open on an M1 Pro Mac

1. Install the free **Tableau Desktop Public Edition** for Apple Silicon from [Tableau's Public download page](https://www.tableau.com/products/public/download). Check the supported macOS version on the download page first.
2. Open `tableau/Procurement_Process_Intelligence.twbx`. All data sources are included; no database account, server or subscription is required.
3. Open `01 | Purchasing overview`.
4. Complete the checks below before publishing. Save the workbook locally after any Tableau migration or layout adjustment.

Choose **Public Edition** specifically. Tableau's separately named **Desktop Free Edition** cannot publish to Tableau Public. See the [official publishing instructions](https://help.tableau.com/current/pro/desktop/en-us/publish_workbooks_tableaupublic.htm).

## Read the four dashboards

### 01 | Purchasing overview

Start with the four metrics: items in scope, eligible items, eligible cohort share, and median recorded cycle. The spend-area selector changes these together.

The full source contains 251,734 purchase-order **items**, with 1,595,923 events. This project studies the `3-way match, invoice after GR` category. An item is not the same as a purchasing document.

The coverage chart retains the excluded items and their first exclusion reason. The cycle and volume charts use the eligible cohort. The cycle chart includes the eligible item count in each mark's tooltip. A high median based on a small group is weaker evidence than a repeated pattern across a larger group.

### 02 | Interval analysis

The three intervals run between creation, goods receipt, invoice receipt and clearing. The median chart and comparison table use eligible items only. Each eligible item contributes one observation to every interval; interval counts should therefore agree.

These are elapsed **calendar days**, not working days, active effort or idle labour. The available timestamps do not establish the cause of an interval. Contractual terms, operational batches and recording practices may be relevant.

### 03 | Scenario and evidence

Select a spend area, an interval and an assumed reduction between 0% and 50%. For each eligible item:

```text
scenario cycle = measured cycle − selected interval × assumed reduction
```

Tableau then takes the median of those per-item scenario cycles. It does **not** add stage medians or subtract a stage median from the overall median. At 0%, the scenario median must equal the measured median.

This is an assumption-based scenario. It does not demonstrate feasibility, causality, staff-time savings or a financial return. A proposed pilot must test the assumption separately.

The item lookup accepts an exact `case_id` from `data/processed/case_metrics.csv`. Its default is a real eligible example recorded in `tableau/build-manifest.json`. Lookup deliberately ignores the spend-area selector, so one item can be inspected independently. An unknown ID produces no mark. An excluded item shows its evidence and status but has no interval bars.

Milestone timestamps are displayed only when that milestone is uniquely recorded. Repeated or missing milestones show their event counts instead of an arbitrary selected time. An unavailable timestamp for a unique milestone is labelled separately. Read the event counts and exclusion status alongside the complete event history; none of these fields proves process completion.

### 04 | Recorded event history

The same item selector displays every recorded event for that item, including complex and excluded cases. The history retains events outside the analytical date window and displays timestamp-quality flags. It does not use the spend-area selector.

Rows are presented by recorded timestamp and then event ID. The ID is a stable display tie-break, not evidence of cause or precedence. Two events with an equal timestamp remain tied. The table fits its width and allows vertical scrolling for longer cases.

## Publish after acceptance

Only the public BPI-derived data is packaged. Do not replace it with restricted data and then publish.

1. With the accepted workbook open in Public Edition, choose **Server → Tableau Public → Save to Tableau Public**.
2. Sign into the intended Tableau Public account.
3. Use a clear title such as **Purchasing Process Intelligence — BPI 2019**.
4. Tableau creates data extracts during publishing.
5. Test all four dashboards at the published URL in a signed-out browser, including every parameter and the selected-item lookup.
6. Record the URL and screenshots in the release evidence, then add the link to the repository README.

Tableau Public makes the workbook and underlying data publicly accessible. A live link has not been created merely because the `.twbx` file exists.

## Validate the committed workbook

From the repository root:

```bash
node tableau/scripts/prepare-data.mjs
java tableau/scripts/ValidateWorkbook.java tableau/Procurement_Process_Intelligence.twb tableau/schema/twb_2026.2.0.xsd evidence/tableau-validation.json
node tableau/scripts/test-validator.mjs
```

`prepare-data.mjs` copies the three PostgreSQL exports into the ignored `tableau/Data/` directory and checks their hashes. It does not rebuild or overwrite either committed workbook. This is the route used to check a fresh clone. Opening the standalone `.twbx` requires none of these preparation steps.

## Rebuild from PostgreSQL outputs

From the repository root, after the PostgreSQL pipeline has produced all three tables:

```bash
node tableau/scripts/build-workbook.mjs
java tableau/scripts/ValidateWorkbook.java tableau/Procurement_Process_Intelligence.twb tableau/schema/twb_2026.2.0.xsd evidence/tableau-validation.json
```

The generator copies, describes and packages the existing PostgreSQL outputs. It does not replace the SQL data transformation. Node.js and Java are development checks; a recruiter opening the packaged workbook does not need them.

Rebuilding overwrites generated workbook files and their embedded data. If the workbook is improved manually in Tableau, preserve that saved version and update the generator deliberately before rebuilding.

## Official references

- [Free Tableau Public authoring and sharing](https://help.tableau.com/current/pro/desktop/en-us/public_faq.htm)
- [Save to Tableau Public](https://help.tableau.com/current/pro/desktop/en-us/publish_workbooks_tableaupublic.htm)
- [Packaged workbooks](https://help.tableau.com/current/pro/desktop/en-us/save_savework_packagedworkbooks.htm)
- [Tableau workbook schemas and validation limits](https://github.com/tableau/tableau-document-schemas)
