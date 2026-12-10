SET search_path = ppi_fixture, pg_catalog;
BEGIN;
DO $$
DECLARE actual timestamp; value text;
BEGIN
    FOREACH value IN ARRAY ARRAY[
        '', ' ', '31-02-2018 00:00:00.000', '29-02-2019 00:00:00.000',
        '01-13-2018 00:00:00.000', '00-01-2018 00:00:00.000',
        '01-01-2018 24:00:00.000', '01-01-2018 00:60:00.000',
        '01-01-2018 00:00:60.000', '1-01-2018 00:00:00.000',
        '01-01-2018 00:00:00', '01-01-2018 00:00:00.000Z',
        ' 01-01-2018 00:00:00.000', '01-01-2018 00:00:00.000 '
    ] LOOP
        IF parse_source_timestamp(value) IS NOT NULL THEN
            RAISE EXCEPTION 'Parser silently repaired invalid value: %', value;
        END IF;
    END LOOP;
    IF parse_source_timestamp(NULL) IS NOT NULL
       OR parse_source_timestamp('29-02-2020 23:59:59.999') <> timestamp '2020-02-29 23:59:59.999'
       OR parse_source_timestamp('01-01-2018 00:00:00.001') <> timestamp '2018-01-01 00:00:00.001' THEN
        RAISE EXCEPTION 'Valid leap date, millisecond or null timestamp contract failed';
    END IF;
    IF EXISTS (SELECT 1 FROM scenario_summary('NO SUCH SPEND AREA', 'Goods receipt to invoice', 0.1)
               WHERE eligible_cases <> 0 OR baseline_median_days IS NOT NULL
                  OR scenario_median_days IS NOT NULL OR mean_assumed_reduction_days IS NOT NULL) THEN
        RAISE EXCEPTION 'Empty scenario must show zero cases and undefined, not zero, medians';
    END IF;
    IF EXISTS (SELECT 1 FROM scenario_summary(NULL, 'Goods receipt to invoice', 0)
               WHERE eligible_cases <> 3 OR baseline_median_days <> 6
                  OR scenario_median_days <> 6 OR mean_assumed_reduction_days <> 0) THEN
        RAISE EXCEPTION 'Fixture baseline or zero scenario is incorrect';
    END IF;
    IF EXISTS (SELECT 1 FROM scenario_summary(NULL, 'Goods receipt to invoice', 0.5)
               WHERE scenario_median_days <> 6
                  OR abs(mean_assumed_reduction_days - 5.0/6.0) > 1e-12) THEN
        RAISE EXCEPTION 'Scenario must transform each case before calculating the median';
    END IF;
END;
$$;

-- Use a transaction so these adversarial rows never enter the saved fixture.
INSERT INTO scoped_events (source_row,case_id,company,vendor,spend_area,item_category,event_id,activity,raw_timestamp,event_time,invalid_timestamp,outside_analysis_window)
VALUES (999001,'SYN-UNKNOWN-TIMES','Synthetic','Synthetic','Synthetic','Synthetic','SQL-UNKNOWN-1','Test','invalid',NULL,1,0),
       (999002,'SYN-UNKNOWN-TIMES','Synthetic','Synthetic','Synthetic','Synthetic','SQL-UNKNOWN-2','Test','invalid',NULL,1,0);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM case_event_timeline WHERE case_id = 'SYN-UNKNOWN-TIMES'
               AND (timestamp_tie_count IS NOT NULL OR recorded_gap_from_previous IS NOT NULL)) THEN
        RAISE EXCEPTION 'Unknown timestamps must not be interpreted as simultaneous events';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM case_event_timeline WHERE case_id = 'SYN-TIE_00010' AND timestamp_tie_count = 2) THEN
        RAISE EXCEPTION 'Actual equal timestamps must remain visible';
    END IF;
END; $$;
ROLLBACK;
