-- Run after the historical pipeline: psql -d procurement_portfolio -f sql/business_questions.sql
-- These queries are read-only. All monetary source values are deliberately
-- excluded: the publisher transformed them, so they cannot establish savings.
SET search_path = ppi_analytics, pg_catalog;

-- 1. How much of the selected population does the simple-flow baseline cover?
SELECT cohort_status, cases, round((100 * share_of_scoped_cases)::numeric, 2) AS percentage
FROM cohort_summary ORDER BY cases DESC, cohort_status;

-- 2. Which spend areas warrant case review, and how representative is each?
-- A long median alone does not establish avoidable delay or a root cause.
SELECT spend_area, scoped_cases, eligible_cases, eligible_vendors,
       round((100 * coverage)::numeric, 2) AS coverage_percent,
       round(median_receipt_to_invoice_days::numeric, 2) AS median_recorded_days,
       round(p90_receipt_to_invoice_days::numeric, 2) AS p90_recorded_days
FROM spend_area_summary
ORDER BY median_receipt_to_invoice_days DESC NULLS LAST, spend_area;

-- 3. Which suppliers in Sales have enough observed simple cases for a review?
-- The 30-case and 50% thresholds are illustrative review rules, not statistical
-- significance tests. Keep company/spend area fixed before comparing vendors.
WITH vendor_coverage AS (
    SELECT company, vendor, spend_area, count(*) AS scoped_cases,
           sum(eligible) AS eligible_cases, avg(eligible::double precision) AS coverage,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY receipt_to_invoice_days) AS median_days
    FROM case_metrics
    WHERE spend_area = 'Sales'
    GROUP BY company, vendor, spend_area
)
SELECT *, dense_rank() OVER (ORDER BY median_days DESC) AS review_order
FROM vendor_coverage
WHERE eligible_cases >= 30 AND coverage >= 0.5
ORDER BY review_order, company, vendor;

-- 4. What events explain the selected case's inclusion, with ties disclosed?
SELECT display_sequence, event_id, activity, event_time,
       timestamp_tie_count, recorded_gap_from_previous
FROM case_event_timeline
WHERE case_id = '2000000106_00001'
ORDER BY display_sequence;

-- 5. How does a 10% assumed stage reduction change the Sales case distribution?
-- This changes recorded elapsed time mathematically; it predicts no intervention.
SELECT * FROM scenario_summary('Sales', 'Goods receipt to invoice', 0.1);

-- 6. Does the zero-reduction control reproduce the baseline exactly?
SELECT * FROM scenario_summary('Sales', 'Goods receipt to invoice', 0);

-- 7. Is changing coverage a possible explanation for apparent monthly changes?
SELECT * FROM monthly_creation_summary ORDER BY creation_month;

-- 8. What remains outside the detailed scope?
SELECT item_category, count(*) AS events, count(DISTINCT case_id) AS item_cases
FROM raw_events GROUP BY item_category ORDER BY item_cases DESC;
