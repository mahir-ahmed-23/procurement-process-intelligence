# Understand the project

This project connects a business decision to data, requirements and testable results. Start with the decision before learning the software.

## 1. The business question

A purchasing team wants to decide where to investigate long intervals. A long interval between two recorded events is a signal, but it does not explain the cause. It might reflect agreed terms, partial deliveries, missing records or an operational problem.

Our job is to choose a defensible investigation priority and explain what additional evidence a manager needs before changing the process. This is an independent study using public historical data; no real stakeholder interviews or business implementation are claimed.

## 2. Understand one row

The original file contains **events**. An item can have many events: creation, goods receipt, invoice receipt and invoice clearance. The case table contains **purchase-order items**. One purchase order can contain several items, so counting items is not the same as counting orders.

SQL turns events into case measures. Tableau and Excel then compare cases. Joining a case table to every event and summing a case value would count that value several times. Write down each table's grain before writing a join.

## 3. Follow a case through SQL

Read the [SQL instructions](../sql/README.md), then follow the scripts in their documented execution order:

1. Load the original source fields without losing text identifiers or quoted content.
2. Validate dates and retain invalid records as visible quality flags.
3. Select the documented process category and group events by item.
4. Count the four required milestones and complexity markers.
5. Apply the eligibility rules and record the primary exclusion reason.
6. Calculate elapsed intervals only for eligible items.
7. Export the case, interval and event tables; independently reconcile them to the source.

A SQL **CTE** gives a name to one step of a query. `GROUP BY` changes the grain by summarising several events into one item. A **window function** adds a comparison or ranking while retaining individual rows. An index helps a database find records efficiently; it does not change the business definition.

## 4. Why some cases are excluded

Some items have multiple receipts or invoices. Their first receipt and last clearance may not belong to the same transaction. Subtracting them can answer the wrong question.

The duration baseline therefore uses a restricted set of items with unambiguous milestones. All other selected items remain visible with exclusion reasons. Of 15,182 selected items, 5,984 enter the baseline. That is 39.42% coverage, not a claim about all purchasing activity.

Always ask whether a chart describes all source items, all items in the selected category, or only eligible items. The [measurement contract](ba/MEASUREMENT_CONTRACT.md) defines the denominator and rules.

## 5. Understand the numbers

The source timestamps do not identify a time zone. We report nominal calendar elapsed days, not business days, staff hours or effort. Equal timestamps do not prove the order in which events occurred.

A median is the middle value after sorting. It is useful when long cases would pull up the average. The median total cycle is generally **not** the sum of the three interval medians.

Logistics has a long measured receipt-to-invoice interval, but very low eligible coverage. Sales is a more defensible starting point for case review because its evidence covers a much larger share of the selected items. Read the [management brief](ba/MANAGEMENT_BRIEF.md) for the actual figures and limitations.

## 6. Use each tool for a reason

| Tool | What to understand | Question to practise |
| --- | --- | --- |
| PostgreSQL / SQL | Source validation, case aggregation, joins and analytical queries | Why did this item enter or leave the baseline? |
| Excel | Formula checks, reconciliation and an editable scenario on the Sales cohort | Can you explain how one input changes the output? |
| Tableau | Coverage, distributions, case lookup and scenario parameters | Can you trace a displayed value to its underlying cases? |
| Jira | Prioritised requirements, user stories and acceptance criteria | What evidence would justify accepting this requirement? |
| GitHub | Readable source, data provenance and reproducible checks | Can another analyst review and reproduce the work? |

The editable process diagrams are supporting communication artifacts. The business reasoning matters more than the drawing application.

## 7. Test an assumption in Excel

The scenario changes one recorded interval by an assumed percentage for **each eligible case**, then recalculates its cycle duration. Only after that do we calculate the cohort median. We never subtract a stage median from a total median.

Try zero, 10% and 50%. Zero must reproduce the historical baseline. Changing the input should affect the dependent formulas and summary consistently. A hypothetical reduction is not an estimated causal effect, a promise, or a measured saving.

Follow [the Excel guide](EXCEL_USER_GUIDE.md) for the workbook's precise scope, controls and native PivotTable exercise.

## 8. Follow a requirement in Jira

Start with a business objective, then a requirement story. Read its acceptance criteria and find the linked test. A populated board alone does not demonstrate good analysis: the value is a clear link between the problem, the proposed behaviour and evidence that it works.

The [Jira package](../jira/README.md) distinguishes import-ready files from an actual imported board. Proposed roles are fictional responsibilities in this case study, not evidence of a real delivery team.

## 9. Practise a short interview demonstration

1. State the business decision and identify the public historical source.
2. Explain the purchase-order-item grain and one important eligibility rule.
3. Show a SQL query and describe why its joins and denominator are correct.
4. Show one measured finding and explain its limitation.
5. Change an Excel or Tableau scenario input and explain the calculation.
6. Follow one requirement to an acceptance test and its actual result.
7. Describe what operational evidence would be needed before a real pilot.

Describe only the work you understand. The next learning step is to rerun one small SQL query, check it in Excel, and explain the result in your own words.
