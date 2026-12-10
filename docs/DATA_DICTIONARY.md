# Analytical output dictionary

The three detailed tables and three summary tables below are UTF-8 CSV exports from the native PostgreSQL pipeline. Empty numeric or timestamp cells represent missing values, not zero. The source file and derived data are governed by the attribution requirements in [DATA_SOURCE.md](DATA_SOURCE.md).

## Shared fields

| Field | Type | Meaning |
| --- | --- | --- |
| `case_id` | Text | Original purchase-document/item identifier. One case is one purchase-order item. |
| `company` | Text | Anonymised company identifier; not a real company name. |
| `vendor` | Text | Anonymised vendor identifier; not a supplier rating. |
| `spend_area` | Text | Source spending-category label. Blank source labels become `(Missing spend area)`. |

Treat identifiers as text, even when they contain only digits. Do not infer a department or business relationship from a category label alone.

## `case_metrics.csv`

**Grain:** one row per scoped item; **15,182 rows**. Primary key: `case_id`.

| Field(s) | Type | Definition |
| --- | --- | --- |
| `item_category` | Text | The source category; all delivered cases are `3-way match, invoice after GR`. |
| `event_count` | Integer | All recorded events belonging to the item in this source. |
| `create_count`, `goods_receipt_count`, `invoice_receipt_count`, `clear_count` | Integer | Counts of the four exact required milestone activities. |
| `change_event_count`, `reversal_event_count`, `other_financial_event_count` | Integer | Recorded activity counts from the explicit lists in the measurement contract. They do not prove an error. |
| `invalid_timestamp_count` | Integer | Events with a missing timestamp or a timestamp that fails strict format/calendar parsing. |
| `outside_window_count` | Integer | Successfully parsed events before 2018-01-01 or at/after 2020-01-01. This is a project scope rule. |
| `create_ms`, `goods_receipt_ms`, `invoice_receipt_ms`, `clear_ms` | Number / missing | Earliest successfully parsed time for the corresponding milestone, expressed on a fixed millisecond arithmetic axis. These can exist for repeated milestones; they do not identify matched invoices. |
| `create_timestamp`, `goods_receipt_timestamp`, `invoice_receipt_timestamp`, `clear_timestamp` | Text / missing | ISO-shaped recorded time, populated only when the corresponding milestone occurs exactly once and its timestamp parses. |
| `cohort_status` | Text | One mutually exclusive eligibility outcome, following the documented precedence. |
| `eligible` | 0 or 1 | One only when all simple-flow baseline rules pass. |
| `missing_milestone` | 0 or 1 | At least one required milestone has count zero. |
| `repeated_milestone` | 0 or 1 | At least one required milestone has count greater than one. |
| `change_or_reversal` | 0 or 1 | At least one listed change or reversal/item-state event occurs. |
| `other_financial_event` | 0 or 1 | A subsequent invoice or vendor debit-memo event occurs. |
| `out_of_order_milestones` | 0 or 1 | All four milestones occur once and parse, but their recorded times are not in nondecreasing reference order. |
| `tied_milestones` | 0 or 1 | All four milestones occur once and parse, and at least one adjacent milestone pair has equal recorded times. |
| `repeat_milestone_event_count` | Integer | Extra occurrences beyond the first of each of the four required milestones, summed with a floor of zero per milestone. Not a count of all repeated activities. |
| `po_to_receipt_days` | Number / missing | Goods-receipt time minus creation time, divided by 86,400,000 milliseconds. Eligible cases only. |
| `receipt_to_invoice_days` | Number / missing | Invoice-receipt time minus goods-receipt time. Same units and eligibility rule. |
| `invoice_to_clear_days` | Number / missing | Clearance time minus invoice-receipt time. Same units and eligibility rule. |
| `total_cycle_days` | Number / missing | Clearance time minus creation time. Same units and eligibility rule. |

The source has no time-zone indicator. The millisecond axis uses a fixed UTC offset for arithmetic only; it does **not** establish that the original events occurred in UTC. These are nominal recorded calendar differences, without daylight-saving or working-calendar correction.

## `stage_metrics.csv`

**Grain:** one eligible item × one interval; **17,952 rows**. Composite key: `case_id` + `stage`. Each of the 5,984 eligible items contributes exactly three rows.

In addition to the shared fields, the table contains:

| Field | Type | Definition |
| --- | --- | --- |
| `stage` | Text | `PO to goods receipt`, `Goods receipt to invoice`, or `Invoice to clearance`. |
| `stage_days` | Number | The corresponding validated case-level duration, in nominal calendar days. |

Do not count these rows as unique items or sum a joined case-level value without accounting for the three rows per item.

## `event_detail.csv`

**Grain:** one original recorded event in the selected category; **319,233 rows**. Primary key: `event_id`. Foreign key: `case_id` to the case table. All scoped events remain present, including events from ineligible cases.

| Field | Type | Definition |
| --- | --- | --- |
| `event_id` | Text | Original event identifier, preserved as text. |
| `activity` | Text | Original recorded activity name. |
| `event_timestamp` | Text / missing | Strictly parsed time formatted `yyyy-MM-ddTHH:mm:ss.SSS`, with no asserted time zone. |
| `raw_timestamp` | Text / missing | The source timestamp representation for audit. |
| `invalid_timestamp` | 0 or 1 | This event's timestamp is absent or cannot be parsed strictly. |
| `outside_analysis_window` | 0 or 1 | This successfully parsed event falls outside the declared 2018–2019 scope window. |

The four shared fields are also present. Sorting equal timestamps by event ID provides a stable display, not proof of business sequence. Monetary values and individual resource identifiers are not included in these analytical outputs.

## `spend_area_summary.csv`

**Grain:** one scoped spend area. This summary is calculated from the case table, without an event join.

| Field(s) | Definition |
| --- | --- |
| `spend_area` | Source category, including the explicit missing-label category. |
| `scoped_cases`, `eligible_cases` | All scoped items and the subset meeting the baseline rules. |
| `coverage` | Eligible count divided by scoped count; a fraction from zero to one. |
| `eligible_vendors` | Distinct anonymised vendor IDs among eligible cases. |
| `median_po_to_receipt_days`, `median_receipt_to_invoice_days`, `median_invoice_to_clear_days`, `median_total_cycle_days` | Continuous 50th percentile of the corresponding eligible-case duration; null when no eligible cases exist. |
| `p90_receipt_to_invoice_days` | Continuous 90th percentile of eligible receipt-to-invoice duration. |

Continuous percentiles interpolate between adjacent ordered observations. Stage medians do not generally add to the median total. Coverage is part of the comparison, not a supplier performance score.

## `cohort_summary.csv`

**Grain:** one primary eligibility outcome. `cohort_status` follows the mutually exclusive precedence in the case table; `cases` counts scoped items and `share_of_scoped_cases` divides that count by all 15,182 scoped items. These counts are not the overlapping quality-flag counts.

## `monthly_creation_summary.csv`

**Grain:** one recorded creation month (`YYYY-MM`) among scoped cases with a unique, successfully parsed creation milestone.

| Field | Definition |
| --- | --- |
| `creation_month` | Month from the unique recorded creation time. |
| `scoped_cases_with_unique_creation` | Scoped cases having one parsed creation milestone in the month. |
| `eligible_cases` | Eligible cases within that monthly population. |
| `coverage` | Eligible cases divided by that month's uniquely created case population. |
| `median_total_cycle_days` | Continuous 50th percentile of total-cycle duration among eligible cases in the month; otherwise null. |

This is a descriptive creation-cohort view. It does not show events occurring in that month, prove a time trend or remove incomplete-follow-up bias.

## `run-summary.json`

The complete export manifest records the source checksum, executed implementation checksums, runtime version, population counts and all six CSV checksums. `publicationComplete` means the local export set was fully installed; it does **not** mean the dashboard or repository was published online. Run `npm run check:provenance` to verify the delivered files against this evidence.

## Business definitions

See the [measurement contract](ba/MEASUREMENT_CONTRACT.md) for eligibility, activity lists, exclusion priority, scenarios and interpretation limits. See the [review record](REVIEW.md) for independent checks and the distinction between data validation and application acceptance.
