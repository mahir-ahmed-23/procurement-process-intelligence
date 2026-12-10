-- Coverage belongs next to each duration statistic. Ranking only eligible
-- duration medians could misleadingly promote low-coverage spend areas.
CREATE VIEW spend_area_summary AS
SELECT spend_area, count(*) AS scoped_cases,
       count(*) FILTER (WHERE eligible = 1) AS eligible_cases,
       count(*) FILTER (WHERE eligible = 1)::double precision / nullif(count(*), 0) AS coverage,
       count(DISTINCT vendor) FILTER (WHERE eligible = 1) AS eligible_vendors,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY po_to_receipt_days) AS median_po_to_receipt_days,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY receipt_to_invoice_days) AS median_receipt_to_invoice_days,
       percentile_cont(0.9) WITHIN GROUP (ORDER BY receipt_to_invoice_days) AS p90_receipt_to_invoice_days,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY invoice_to_clear_days) AS median_invoice_to_clear_days,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY total_cycle_days) AS median_total_cycle_days
FROM case_metrics GROUP BY spend_area;

CREATE VIEW cohort_summary AS
SELECT cohort_status, count(*) AS cases,
       count(*)::double precision / sum(count(*)) OVER () AS share_of_scoped_cases
FROM case_metrics GROUP BY cohort_status;

-- A deterministic display sequence, not proof of order between tied events.
-- The companion tie_count makes that limitation inspectable for every row.
CREATE VIEW case_event_timeline AS
SELECT case_id, event_id, activity, event_time,
       row_number() OVER (PARTITION BY case_id ORDER BY event_time NULLS LAST, event_id COLLATE "C") AS display_sequence,
       CASE WHEN event_time IS NOT NULL
            THEN count(*) OVER (PARTITION BY case_id, event_time) END AS timestamp_tie_count,
       event_time - lag(event_time) OVER (
           PARTITION BY case_id ORDER BY event_time NULLS LAST, event_id COLLATE "C"
       ) AS recorded_gap_from_previous
FROM scoped_events;

-- Monthly creation cohorts retain denominator/coverage. Recent cohorts may
-- have incomplete follow-up; this view is descriptive, not a trend forecast.
CREATE VIEW monthly_creation_summary AS
SELECT left(create_timestamp, 7) AS creation_month,
       count(*) AS scoped_cases_with_unique_creation,
       sum(eligible) AS eligible_cases,
       avg(eligible::double precision) AS coverage,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY total_cycle_days) AS median_total_cycle_days
FROM case_metrics
WHERE create_timestamp IS NOT NULL
GROUP BY left(create_timestamp, 7);

-- Scenario transformation happens PER CASE before the median is calculated.
-- Arguments are explicit; invalid assumptions fail rather than silently clamp.
CREATE FUNCTION scenario_summary(selected_area text, selected_stage text, reduction double precision)
RETURNS TABLE (eligible_cases bigint, baseline_median_days double precision,
               scenario_median_days double precision, mean_assumed_reduction_days double precision)
LANGUAGE plpgsql STABLE
SET search_path FROM CURRENT
AS $$
BEGIN
    IF selected_stage IS NULL OR selected_stage NOT IN (
        'PO to goods receipt', 'Goods receipt to invoice', 'Invoice to clearance'
    ) OR reduction IS NULL OR reduction < 0 OR reduction > 0.5 OR reduction = 'NaN'::double precision THEN
        RAISE EXCEPTION 'Select a valid stage and a finite reduction from 0 to 0.5';
    END IF;
    RETURN QUERY
    WITH selected_cases AS (
        SELECT total_cycle_days,
               CASE selected_stage
                   WHEN 'PO to goods receipt' THEN po_to_receipt_days
                   WHEN 'Goods receipt to invoice' THEN receipt_to_invoice_days
                   WHEN 'Invoice to clearance' THEN invoice_to_clear_days
               END AS stage_days
        FROM case_metrics
        WHERE eligible = 1 AND (selected_area IS NULL OR spend_area = selected_area)
    )
    SELECT count(*),
           percentile_cont(0.5) WITHIN GROUP (ORDER BY total_cycle_days),
           percentile_cont(0.5) WITHIN GROUP (ORDER BY total_cycle_days - stage_days * reduction),
           avg(stage_days * reduction)
    FROM selected_cases;
END;
$$;
