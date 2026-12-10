# Start here

The project is designed for Business Analyst and Data Analyst portfolios. You can review the decision and evidence before installing anything.

## Review first

1. Read the [management brief](docs/ba/MANAGEMENT_BRIEF.md): what should the team investigate, and why?
2. Open the [Excel workbook](excel/Procurement_Analysis_Workbook.xlsx) and follow the [Excel guide](docs/EXCEL_USER_GUIDE.md). Change the documented scenario input and check the dependent results.
3. Open the [Tableau workbook](tableau/Procurement_Process_Intelligence.twbx) in Tableau Desktop Public Edition. Read the native [acceptance checklist](docs/TABLEAU_ACCEPTANCE.md); structural checks alone do not establish that the dashboard renders correctly.
4. Read one [Jira requirement Task](jira/LIVE_BACKLOG.md), its user story, acceptance criteria and linked test. The local backlog can be reviewed without Jira access.
5. Follow the [learning guide](docs/LEARNING_GUIDE.md) when you are ready to understand the SQL and business reasoning.

## Your Mac setup

The main tools are PostgreSQL, Excel for web, Tableau Public, Jira Free and GitHub. Your M1 Pro is an Apple Silicon chip. Check your actual macOS version against the current installer requirements; a chip name alone does not establish operating-system compatibility.

- **PostgreSQL:** use the [official macOS options](https://www.postgresql.org/download/macosx/) and follow the [SQL setup](sql/README.md). Postgres.app is one local option. Use a separate project database; no paid hosting is needed.
- **Excel:** upload the delivered `.xlsx` to your own Microsoft account and open it in Excel for web. See the workbook guide for supported features and the checks to perform there.
- **Tableau:** use **Tableau Desktop Public Edition**, which supports publishing to Tableau Public. The separately named Desktop Free Edition has different publishing capabilities. The packaged workbook targets 2026.2 or newer.
- **Jira:** the backlog is already created in **My Data Science Team (KAN)**: 4 epics and 18 Tasks. Use the [live mapping and guide](jira/README.md); do not re-import the fresh-import CSV into that project. The board, representative descriptions, epic hierarchy and dependencies have passed visual inspection. Actual technical reviews record 9 requirements Done, 2 In Progress and 7 To Do; remaining Tableau gates and your later practice explanation stay explicit.
- **GitHub:** the [public repository](https://github.com/mahir-ahmed-23/procurement-process-intelligence) contains the code, workbooks, data and review evidence. Hosted Linux, Windows, macOS and PostgreSQL checks passed. The public interactive Tableau dashboard still requires native acceptance and publication.

## Reproduce the data

The [SQL guide](sql/README.md) documents loading the official source, executing transformations and exporting data. The source download is about 37 MB compressed and 527 MB extracted; checksums are verified before use. The public source is historical and anonymised, and its attribution must remain with the derived data.

The analytical tables have different grains: one row per item, one row per eligible item and interval, and one row per event. Read the [measurement contract](docs/ba/MEASUREMENT_CONTRACT.md) before interpreting a number.

After cloning, run `npm run data:prepare` to expand the bundled event export. This verifies the compressed file and restored CSV against their recorded checksums. It does not download the original source or rerun PostgreSQL.

Node.js 22+ runs download and verification utilities. Java 17+ runs the optional Tableau structure validator. Opening the packaged Tableau workbook or the Excel file does not require these developer checks.

## What still needs an account or native application

The [release record](docs/RELEASE_VALIDATION.md) identifies what actually passed. It keeps separate the SQL checks, Excel formula and package checks, native Excel for web acceptance, native Tableau behaviour, live Jira API verification, Jira visual acceptance, hosted CI and public publication. Do not report an unperformed step as completed.
