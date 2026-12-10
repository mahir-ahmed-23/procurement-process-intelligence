-- These are executable contracts, not an assumption that the SQL is correct.
-- Independent JavaScript reconciliation checks the source separately.
DO $$
BEGIN
    IF (SELECT count(*) FROM case_metrics)
       <> (SELECT count(DISTINCT case_id) FROM scoped_events) THEN
        RAISE EXCEPTION 'Case grain contract failed';
    END IF;
    IF (SELECT sum(event_count) FROM case_metrics)
       <> (SELECT count(*) FROM scoped_events) THEN
        RAISE EXCEPTION 'Event-count reconciliation failed';
    END IF;
    IF (SELECT count(*) FROM stage_metrics)
       <> 3 * (SELECT count(*) FROM case_metrics WHERE eligible = 1) THEN
        RAISE EXCEPTION 'Expected three stages per eligible case';
    END IF;
    IF EXISTS (SELECT 1 FROM case_metrics WHERE eligible = 1
               AND abs(total_cycle_days - po_to_receipt_days
                       - receipt_to_invoice_days - invoice_to_clear_days) > 1e-10) THEN
        RAISE EXCEPTION 'Stage durations do not sum to the total';
    END IF;
    IF EXISTS (SELECT 1 FROM case_metrics WHERE (eligible = 1) <> (cohort_status = 'Eligible')) THEN
        RAISE EXCEPTION 'Eligibility label disagrees with its flag';
    END IF;
    IF EXISTS (SELECT 1 FROM scenario_summary(NULL, 'Goods receipt to invoice', 0)
               WHERE baseline_median_days IS DISTINCT FROM scenario_median_days
                  OR mean_assumed_reduction_days <> 0) THEN
        RAISE EXCEPTION 'Zero-reduction scenario does not reproduce baseline';
    END IF;
END;
$$;
