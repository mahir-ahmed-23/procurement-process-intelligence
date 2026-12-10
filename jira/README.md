# Jira requirements and acceptance backlog

The live procurement backlog contains **4 epics and 18 requirement Tasks** in **My Data Science Team (KAN)** on [mahirahmed.atlassian.net](https://mahirahmed.atlassian.net). Each Task contains a user story, requirement and acceptance-test references, criteria, a priority rationale and repository evidence. This is an independent public-data case study; no client meetings, stakeholder approval or production rollout are implied.

The work items were created through the connected Atlassian API on **9 December 2026**, with actual keys **KAN-4–KAN-25**. The fresh-import CSV was not used. The existing KAN board is board **2**, with To Do, In Progress and Done statuses. This work did not make the Jira site public or change access permissions.

**Acceptance status:** API verification and native visual acceptance are separate. The [live record](live-verification.json) records the read-back results for keys, hierarchy, priorities, descriptions, labels, dependency links and the actual review transition. UAT-17 passed technical acceptance on 9 December 2026 after the actual board, epic hierarchy, representative criteria and dependency directions were inspected in Jira. [Native review record and screenshots](../evidence/jira/README.md) are retained. This is not business-user or client sign-off.

## Review without a Jira account

The [live key mapping](LIVE_BACKLOG.md), [readable backlog](BACKLOG.md), [requirements](../docs/ba/REQUIREMENTS_TRACEABILITY.md), [UAT plan](../docs/ba/UAT_PLAN.md) and [decision log](../docs/ba/DECISION_LOG.md) are included in the project. A recruiter can review the requirements and acceptance evidence without access to the private Jira site.

| File | Purpose |
| --- | --- |
| [LIVE_BACKLOG.md](LIVE_BACKLOG.md) | Actual Jira keys and links mapped to portfolio references. |
| [live-verification.json](live-verification.json) | Recorded live API checks, native evidence reference and their limits. |
| [backlog.json](backlog.json) | Editable source of the epics and requirement user stories. |
| [procurement-backlog.csv](procurement-backlog.csv) | UTF-8 CSV for a fresh import into another suitable destination; not an update file. |
| [BACKLOG.md](BACKLOG.md) | Readable acceptance specification generated from the source. |
| [validation.json](validation.json) | Local structure, traceability and round-trip checks only. |
| [import.test.mjs](import.test.mjs) | Negative tests for broken hierarchy, traceability, dependencies and CSV escaping. |

## Organisation and status

The four epics group the work by business outcome: trusted measurements, inspectable findings, a testable proposal and a reproducible portfolio. KAN supports **Epic → Task**, so the 18 user stories use the Task work type. This does not change their requirement or acceptance-test mappings.

All items were created **To Do** as an acceptance-review queue. Existing implementation evidence is described in the [release validation record](../docs/RELEASE_VALIDATION.md); these initial statuses do not recreate development history. The Jira implementation review **PPI-R17 / KAN-24** moved from **To Do → In Progress → Done** during the actual verification and native visual review. Consult the live record for the observed final status.

| Status | Meaning in this portfolio |
| --- | --- |
| To Do | Acceptance review has not started or a required check remains pending. |
| In Progress | The named review is underway; the description records evidence and remaining checks. |
| Done | The stated criteria have actual evidence and any required native application checks have passed. A technical pass does not imply business-user sign-off. |

“Must” and “Should” are scope priorities. Jira's Highest/High/Medium values order review attention: input, grain, eligibility and interval correctness are Highest because their failure invalidates downstream findings; other release gates are High; the interview walkthrough is Medium. A low numerical item ID is not a business-priority rank.

Each live item has its stable portfolio-reference label, such as `ppi-r01`, plus `procurement-process-intelligence`. Dependencies use actual **blocks / is blocked by** relationships as recorded in the live verification, while the source descriptions retain portable reference IDs. No fabricated sprint dates, estimates, burndown charts or team velocity figures are included.

Useful JQL:

```text
project = KAN AND labels = procurement-process-intelligence ORDER BY key ASC
project = KAN AND labels = ppi-r01
project = KAN AND labels = procurement-process-intelligence AND statusCategory != Done ORDER BY priority DESC, key ASC
```

## Generate and check the local files

Run from the repository root with the documented Node version:

```bash
node jira/build-import.mjs
node --test jira/import.test.mjs
node jira/validate-import.mjs
node jira/verify-live-snapshot.mjs
```

The generator does not call Jira or modify a remote site. It quotes every CSV cell, escapes literal quotation marks and preserves multiline descriptions. Parent epics precede their requirement Tasks. The checker verifies the generated files against their JSON source and confirms the referenced local documents exist. It does not refresh the live verification snapshot or establish UI acceptance.

## Current requirement review

Actual technical reviews now support **9 requirements Done, 2 In Progress and 7 To Do**. The [live mapping](LIVE_BACKLOG.md) and [per-requirement evidence](../evidence/jira/requirement-review.json) explain every status. No dependency was removed to make the board appear complete. The author walkthrough remains pending personal practice; no client or business-user acceptance is implied.

## Optional fresh import into another Jira destination

**Do not import this CSV into KAN again.** The intended 22 items already exist. For any partial run or later repair, search the stable `ppi-...` labels first and use the actual key mapping; numeric CSV IDs are not live keys.

The CSV remains useful for reproducing the backlog in a separate destination with **Epic → Task** support. Use a dedicated software project/space or an expressly authorised personal project. The standard hierarchy requires no custom paid hierarchy or Marketplace testing app. Site terminology and import menus may vary.

An organisation, site or Jira administrator can use the available CSV import route, such as **Create space → Import data → CSV** or **Settings → System → External System Import**. Select [procurement-backlog.csv](procurement-backlog.csv), choose the destination and inspect the mappings and preview before committing an import.

| CSV column | Jira field/value mapping |
| --- | --- |
| Work type | Work type / Issue type; explicitly map Epic to Epic and Task to Task. |
| Work item ID | Work item ID / Issue ID; temporary references within this CSV. |
| Parent | Parent; each Task contains its epic's numeric CSV ID. |
| Summary | Summary. |
| Description | Description; user story, criteria, rationale, dependencies and artifact paths. |
| Priority | Map Highest, High and Medium to the destination priority values. |
| Status | Map To Do to the destination's initial To Do status. |
| Labels | Labels; one stable portfolio reference per row, such as `ppi-r01`. The live creation also uses the common procurement label. |

The CSV intentionally has no Jira keys, assignees, reporters, dates, comments or completion records. Jira assigns actual keys. No users need to be invited or imported. Check the destination's access setting and retain the actual result/error log. If parent mapping is unavailable, resolve it before treating a flattened import as a completed hierarchy.

After a fresh import, reconcile 22 items, record their keys, check each Task's parent and content, and create the dependency links using that destination's actual keys. Never infer keys from import order.

## Completed native visual acceptance

The signed-in Jira interface was inspected on 9 December 2026. The project owner approved publication of the checked native screenshots; the exact reviewed capture files are included in this repository. The [native record](../evidence/jira/native-validation.json) and [native screenshots](../evidence/jira/README.md) preserve the observed results:

1. The procurement-filtered board showed 18 requirement cards in readable columns. The three existing onboarding Tasks were filtered out, not changed.
2. KAN-4 showed all six intended children, KAN-8 through KAN-13, with their priorities.
3. KAN-14 showed its user story, R-07/UAT-07 mapping, three numbered acceptance criteria and parent KAN-5.
4. Its six visible dependency links had the correct directions.
5. KAN-24 showed its actual review evidence and parent KAN-7. After the checks passed, its description was updated and its real workflow advanced to Done.

The published native captures show representative rendering, while complete API checks cover all 22 records, 18 parents, 54 criteria and 33 directed dependencies. The two initial board captures record the review while KAN-24 was In Progress and the accepted state with KAN-24 Done. The completion is also captured in the live snapshot and changelog evidence. A subsequent per-requirement review recorded 9 requirements Done, 2 In Progress and 7 To Do. The measurement-quality epic also completed after all six children passed. See the [review mapping](../evidence/jira/requirement-review.json) and [final board capture](../evidence/jira/jira-board-technical-review.jpg). R-11 and R-16 retain In Progress despite passing their own criteria because their Tableau-related prerequisites remain open.

The Jira site remains access-controlled. The [public GitHub repository](https://github.com/mahir-ahmed-23/procurement-process-intelligence) contains the reviewable project files. After the initial 131-file publication was verified, all 22 Jira items were updated with direct evidence links and read back through the API. The captured descriptions contain 156 file-link occurrences pointing to 48 distinct published paths, including the shipped compressed event data. The approved native captures are now included alongside their manifests and written observations. The readable export makes recruiter review independent of Jira access.

The [snapshot](live-snapshot.json) records the initial publication commit and linked paths. The offline verifier checks those paths against the local checkout and confirms that every requirement artifact has a link; it does not repeat a GitHub network request. Links follow the repository's `main` branch, so later revisions can update their contents.

## Official import references

Checked 9 December 2026. The exact interface depends on the Jira site and rollout:

- [Prepare a CSV file for import](https://support.atlassian.com/jira-software-cloud/docs/prepare-a-csv-file-for-import/): summary, quoting and ID/parent fields.
- [Import data to Jira using a CSV file](https://support.atlassian.com/jira-software-cloud/docs/import-data-to-a-software-project-using-a-csv-file/): importer, permission and mapping steps.
- [Map column data to work types](https://support.atlassian.com/jira-software-cloud/docs/map-column-data-to-issue-types/): Free-plan hierarchy and type mapping.
- [Keep parent-child relationships during CSV import](https://support.atlassian.com/jira/kb/map-issueid-parentid-fields-jira-csv-import/): company-managed import troubleshooting.

These references support the optional fresh-import format. The delivered live backlog was created through the connected Atlassian API; its actual keys and configuration are recorded separately in the live evidence.
