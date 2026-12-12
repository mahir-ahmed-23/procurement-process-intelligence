# Acceptance tests

Use the [reference data](../DATA_SOURCE.md) and record the application version, inputs, observed values and any discrepancy. The table defines expected behaviour. [Technical results](../RELEASE_VALIDATION.md) cover the tests performed so far. Business-user sign-off remains open.

| Test | Action | Expected result |
| --- | --- | --- |
| UAT-01 | Verify the CSV checksum and profile. | 1,595,923 events and 251,734 items. |
| UAT-02 | Inspect a document with several items. | Each item has one case row and retains its original ID. |
| UAT-03 | Sum the four source groups and the scoped outcomes. | 251,734 source items. The 15,182 scoped items include 5,984 eligible and 9,198 excluded. |
| UAT-04 | Apply the [priority rules](MEASUREMENT_CONTRACT.md) to `4507000252_00130`. | Missing clearance takes precedence over repeated receipt. Both flags remain visible. |
| UAT-05 | Recalculate `2000000106_00001` from timestamps. Check an excluded item. | 37.25 days for the eligible item. The excluded duration is blank. |
| UAT-06 | Compare a repeated receipt with an explicit reversal. | Flags distinguish the events without assigning fault. |
| UAT-07 | Filter eligible Sales items and recompute the receipt-to-invoice median. | 1,551 items, 59.43% coverage and 29.03 days. |
| UAT-08 | Look up `4507001319_00001` and `4507027474_00010`. | The first item has a timestamp tie. The second has 990 events, including four outside the window. |
| UAT-09 | Select Real Estate, reset to all areas and enter `NO_MATCH` in item history. | No eligible Real Estate items. Reset restores 5,984 eligible items. An unmatched ID clears both history panels. |
| UAT-10 | Open the two draw.io files and compare their SVG previews. | Labels and connectors are editable. The proposed control is distinct from the reference process. |
| UAT-11 | Trace the Sales recommendation to the data. | Segment counts, alternative explanations and pilot measures support the proposal. |
| UAT-12 | Run the [SQL pipeline](../../sql/README.md) in a dedicated database. | Assertions pass and the manifest reconciles all exports. |
| UAT-13 | Open the desktop package and inspect its sheets, filters and dashboards. | All data resolves locally. Titles and labels remain readable. |
| UAT-14 | In Tableau, select Sales and reduce receipt-to-invoice time by 0%, 10% and 50%. | Median cycles are 55.44, 51.91 and 37.68 days. |
| UAT-15 | Walk through the [Sales example](../LEARNING_GUIDE.md). | The reader can explain the unit, exclusions, scenario and limits. |
| UAT-16 | Filter CaseIndex to Sales in Excel and change Scenario D6. | 2,610 Sales rows, nine matching checks and a recalculated median. |
| UAT-17 | Compare the Jira hierarchy with the backlog. | Four epics, 18 tasks, 54 criteria and 33 directed dependencies. |
| UAT-18 | Match SQL results by key and compare Excel and Tableau using the same Sales assumptions. | Source fields agree within numerical tolerance. All three UAT-14 medians agree at two decimal places. |
