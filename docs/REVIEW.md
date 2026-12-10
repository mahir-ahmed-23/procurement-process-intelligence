# Independent review

This review checks the analysis, code and claims separately. Passing a data test does not prove that Tableau has rendered correctly or that a process owner has accepted an improvement proposal.

## Measurement and business reasoning

- The source reconciles to 1,595,923 events and 251,734 purchase-order items. All exported item/event values are independently checked against the pinned original.
- The source is Windows-1252, identifiers remain text, and analytical CSVs use UTF-8. Quoted commas, quotation marks and line endings are explicitly tested.
- One case is one purchase-order item. Repeated receipts and invoices are retained and are not forced into a matched transaction.
- The measurement contract specifies the analyst-selected 2018–2019 window, overlapping flags, primary exclusion precedence and restricted eligible cohort.
- Coverage accompanies duration comparisons. The Sales investigation recommendation considers sample size and representativeness; a high Logistics median alone does not justify a process change.
- Timestamp arithmetic does not claim a source time zone or a working calendar. A long recorded interval does not establish avoidability, cause, staff effort or monetary savings.
- The scenario changes each eligible case before recalculating the median. Stage medians are not added or subtracted as if they described the same middle case.
- Business roles, requirements and pilot design are proposed. No interviews, production implementation, client acceptance or realised improvement are claimed.

## Defects identified and resolved

| Finding | Resolution and check |
| --- | --- |
| A strict PL/pgSQL date parser with an exception handler was incorrectly marked safe for parallel workers. The full-source run exposed the failure that the small fixture did not. | Marked the parser `PARALLEL UNSAFE`; reran native boundary tests and the complete original dataset successfully. |
| Multiple unknown timestamps could be counted as an apparent timestamp tie. | Invalid timestamps now receive a null tie count; tested with multiple invalid times in one case. |
| A reusable scenario function must not depend on the caller's search path. | Captured the project search path and tested a valid schema-qualified call from the default path. |
| Failed reruns could leave unqualified prior success evidence or partially installed files. | Failed attempts record their phase and commit state. A complete export manifest and checksum gate identify usable outputs. |
| A schema marker alone would not protect an external object dependent on a project table from `DROP ... CASCADE`. | The runner refuses cross-schema dependants; a native test verifies an external view survives the refusal. |
| A fixture destination could overwrite historical exports. | Protected the canonical data directories, including resolved aliases, and tested rejection before publication. |
| A Tableau negative test expected every CSV header to be quoted. PostgreSQL correctly writes an unquoted header. | Made the defect injection independent of optional quoting and asserted that the injection actually changed the input; all three negative tests pass. |
| Early Excel requirements promised a saved native PivotTable without dependable export support. | Aligned charter, story, requirement and UAT scope to native Tables and verified formula summaries; retained a clearly optional native PivotTable exercise. |
| A Jira CSV could be mistaken for a live board or reconstructed team history. | Kept local file validation separate from live import, real keys and transitions. No fabricated assignees, meetings, sprint dates or stakeholder approval. |

## Checks and limits

Native PostgreSQL execution, exact migration comparison, independent original-source reconciliation, release invariants, Excel saved-file/formula checks, Tableau structural checks and Jira file validation are recorded in the [release validation record](RELEASE_VALIDATION.md).

The original-source comparison checks every scoped case and event rather than a convenient sample. The migration comparison records both input hashes and compares logical keys, allowing harmless differences in row ordering and CSV quoting.

Native Excel web behaviour, native Tableau rendering/interactions, live Jira acceptance, hosted CI and publication must be observed separately. Their current status is explicit in the release record and application guides. There is no claim that a synthetic fixture or schema validator establishes those outcomes.
