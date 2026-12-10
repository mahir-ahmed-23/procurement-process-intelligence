# Tableau acceptance record

**Native runtime status: not yet executed. Publication status: not yet published.**

The automated report in `evidence/tableau-validation.json` covers XML syntax, named references, layout bounds, CSV headers and portable package contents. It does not cover rendering, calculation evaluation, parameter behaviour or browser interaction. The checks below must be performed in Tableau Public Edition 2026.2 or newer before changing the runtime status.

Record the tested Tableau build, macOS version, date, reviewer and actual results. Do not mark a check passed from source inspection alone.

| ID  | Check                                                              | Expected result                                                                                            | Runtime result |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------- |
| T01 | Open the `.twbx` on a clean machine                                | Three embedded data sources load without missing-file prompts; four dashboards appear                      | Not run        |
| T02 | Open all dashboards at 1200 px width                               | Titles, controls and chart labels are readable; no overlapping or clipped objects                          | Not run        |
| T03 | Compare overview totals to the independently checked PostgreSQL outputs | Scope count, eligible count and eligible share agree                                                       | Not run        |
| T04 | Compare the median cycle to the verification report                | Median is computed on eligible items only; units are calendar days                                         | Not run        |
| T05 | Select a spend area, then restore All spend areas                  | All overview and interval metrics use the same selected scope and reset correctly                          | Not run        |
| T06 | Hover a cycle-by-spend-area mark                                   | Tooltip includes the eligible item count as well as the median                                             | Not run        |
| T07 | Compare interval observation counts                                | Three interval counts match the selected eligible item count                                               | Not run        |
| T08 | Set scenario reduction to 0%                                       | Measured and scenario median cycles match exactly before display rounding                                  | Not run        |
| T09 | Test 10% and 50% on each of the three intervals                    | Result agrees with per-item scenario recomputation; values remain nonnegative                              | Not run        |
| T10 | Lookup the default eligible case                                   | Correct metadata and counts appear; stage bars reconcile to its measured cycle                             | Not run        |
| T11 | Lookup a real excluded case                                        | Exclusion status/counts appear; stage bars are absent, not zero-filled                                     | Not run        |
| T12 | Lookup an invalid ID                                               | No data mark is displayed; no other case's details remain visible                                          | Not run        |
| T13 | Change spend area while an item is selected                        | Item lookup remains unchanged, as labelled                                                                 | Not run        |
| T14 | Save locally, close, and reopen                                    | Data, parameter defaults and layout persist                                                                | Not run        |
| T15 | Publish and open while signed out                                  | Intended account and title are correct; four dashboards and controls work                                  | Not run        |
| T16 | Inspect the public download                                        | Only the public-source derivative tables are included                                                      | Not run        |
| T17 | Lookup a complex item in Recorded event history                    | Every event is present; count matches `event_count`; repeated milestones and financial events are retained | Not run        |
| T18 | Inspect a timestamp tie and an outside-window event                | Equal times remain equal; event ID is only a display tie-break; outside-window flag is visible             | Not run        |
| T19 | Inspect a long event history                                       | Rows remain readable and vertical scrolling works; the entire table is not compressed to fit its height    | Not run        |

Do not add screenshots rendered by another charting tool as evidence that Tableau passed these checks. If a check fails, fix the workbook and rerun the affected checks and structural validation.
