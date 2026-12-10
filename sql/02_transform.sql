-- Reject contradictory item attributes instead of splitting one item into
-- several apparently valid cases. The check covers the whole source.
DO $$
BEGIN
    IF EXISTS (
        SELECT case_id FROM raw_events
        GROUP BY case_id
        HAVING count(DISTINCT (company, vendor, spend_area, item_category,
                               purchasing_document, item,
                               goods_receipt, gr_based_invoice_verification)) > 1
    ) THEN
        RAISE EXCEPTION 'Conflicting case attributes: inspect source before analysis';
    END IF;
END;
$$;

CREATE TABLE scoped_events AS
WITH parsed AS MATERIALIZED (
    SELECT source_row, case_id, company, vendor,
           CASE WHEN spend_area IS NULL OR btrim(spend_area) = ''
                THEN '(Missing spend area)' ELSE spend_area END AS spend_area,
           item_category, event_id, activity, coalesce(raw_timestamp, '') AS raw_timestamp,
           parse_source_timestamp(raw_timestamp) AS event_time
    FROM raw_events
    WHERE item_category = '3-way match, invoice after GR'
)
SELECT *,
       (event_time IS NULL)::integer AS invalid_timestamp,
       coalesce((event_time < timestamp '2018-01-01'
                 OR event_time >= timestamp '2020-01-01')::integer, 0)
           AS outside_analysis_window
FROM parsed;

ALTER TABLE scoped_events ADD PRIMARY KEY (event_id);
CREATE INDEX scoped_events_case_time_idx
    ON scoped_events (case_id, event_time, event_id);
ANALYZE scoped_events;

-- One row per purchase-order item. Conditional aggregates keep repeated and
-- missing milestones visible; min() is not interpreted as matching invoices.
CREATE TABLE case_metrics AS
WITH totals AS (
    SELECT case_id, min(company) AS company, min(vendor) AS vendor,
           min(spend_area) AS spend_area, min(item_category) AS item_category,
           count(*) AS event_count,
           count(*) FILTER (WHERE activity = 'Create Purchase Order Item') AS create_count,
           count(*) FILTER (WHERE activity = 'Record Goods Receipt') AS goods_receipt_count,
           count(*) FILTER (WHERE activity = 'Record Invoice Receipt') AS invoice_receipt_count,
           count(*) FILTER (WHERE activity = 'Clear Invoice') AS clear_count,
           count(*) FILTER (WHERE activity IN (
               'Change Quantity', 'Change Price', 'Change Approval for Purchase Order',
               'Change Delivery Indicator', 'Change Storage Location', 'Change Currency',
               'Change Final Invoice Indicator', 'Change payment term',
               'Change Rejection Indicator')) AS change_event_count,
           count(*) FILTER (WHERE activity IN (
               'Cancel Invoice Receipt', 'Cancel Goods Receipt', 'Cancel Subsequent Invoice',
               'Delete Purchase Order Item', 'Reactivate Purchase Order Item')) AS reversal_event_count,
           count(*) FILTER (WHERE activity IN (
               'Record Subsequent Invoice', 'Vendor creates debit memo')) AS other_financial_event_count,
           sum(invalid_timestamp) AS invalid_timestamp_count,
           sum(outside_analysis_window) AS outside_window_count,
           min(event_time) FILTER (WHERE activity = 'Create Purchase Order Item') AS create_time,
           min(event_time) FILTER (WHERE activity = 'Record Goods Receipt') AS goods_receipt_time,
           min(event_time) FILTER (WHERE activity = 'Record Invoice Receipt') AS invoice_receipt_time,
           min(event_time) FILTER (WHERE activity = 'Clear Invoice') AS clear_time
    FROM scoped_events
    GROUP BY case_id
), flags AS (
    SELECT *,
           (least(create_count, goods_receipt_count, invoice_receipt_count, clear_count) = 0)::integer AS missing_milestone,
           (greatest(create_count, goods_receipt_count, invoice_receipt_count, clear_count) > 1)::integer AS repeated_milestone,
           (change_event_count + reversal_event_count > 0)::integer AS change_or_reversal,
           (other_financial_event_count > 0)::integer AS other_financial_event,
           greatest(create_count - 1, 0) + greatest(goods_receipt_count - 1, 0)
             + greatest(invoice_receipt_count - 1, 0) + greatest(clear_count - 1, 0)
               AS repeat_milestone_event_count
    FROM totals
), ordering AS (
    SELECT *,
           (missing_milestone = 0 AND repeated_milestone = 0
            AND create_time IS NOT NULL AND goods_receipt_time IS NOT NULL
            AND invoice_receipt_time IS NOT NULL AND clear_time IS NOT NULL
            AND (create_time > goods_receipt_time OR goods_receipt_time > invoice_receipt_time
                 OR invoice_receipt_time > clear_time))::integer AS out_of_order_milestones,
           (missing_milestone = 0 AND repeated_milestone = 0
            AND create_time IS NOT NULL AND goods_receipt_time IS NOT NULL
            AND invoice_receipt_time IS NOT NULL AND clear_time IS NOT NULL
            AND (create_time = goods_receipt_time OR goods_receipt_time = invoice_receipt_time
                 OR invoice_receipt_time = clear_time))::integer AS tied_milestones
    FROM flags
), classified AS (
    SELECT *, CASE
        WHEN invalid_timestamp_count > 0 THEN 'Invalid timestamp'
        WHEN outside_window_count > 0 THEN 'Outside analysis window'
        WHEN missing_milestone > 0 THEN 'Missing milestone'
        WHEN repeated_milestone > 0 THEN 'Repeated milestone'
        WHEN change_or_reversal > 0 THEN 'Change or reversal'
        WHEN other_financial_event > 0 THEN 'Other financial event'
        WHEN out_of_order_milestones > 0 THEN 'Out-of-order milestones'
        ELSE 'Eligible' END AS cohort_status
    FROM ordering
)
SELECT case_id, company, vendor, spend_area, item_category,
       event_count, create_count, goods_receipt_count, invoice_receipt_count, clear_count,
       change_event_count, reversal_event_count, other_financial_event_count,
       invalid_timestamp_count, outside_window_count,
       (extract(epoch FROM create_time) * 1000)::bigint AS create_ms,
       (extract(epoch FROM goods_receipt_time) * 1000)::bigint AS goods_receipt_ms,
       (extract(epoch FROM invoice_receipt_time) * 1000)::bigint AS invoice_receipt_ms,
       (extract(epoch FROM clear_time) * 1000)::bigint AS clear_ms,
       CASE WHEN create_count = 1 THEN iso_timestamp(create_time) END AS create_timestamp,
       CASE WHEN goods_receipt_count = 1 THEN iso_timestamp(goods_receipt_time) END AS goods_receipt_timestamp,
       CASE WHEN invoice_receipt_count = 1 THEN iso_timestamp(invoice_receipt_time) END AS invoice_receipt_timestamp,
       CASE WHEN clear_count = 1 THEN iso_timestamp(clear_time) END AS clear_timestamp,
       cohort_status, (cohort_status = 'Eligible')::integer AS eligible,
       missing_milestone, repeated_milestone, change_or_reversal, other_financial_event,
       out_of_order_milestones, tied_milestones, repeat_milestone_event_count,
       CASE WHEN cohort_status = 'Eligible'
            THEN (extract(epoch FROM (goods_receipt_time - create_time)) * 1000)::double precision / 86400000 END AS po_to_receipt_days,
       CASE WHEN cohort_status = 'Eligible'
            THEN (extract(epoch FROM (invoice_receipt_time - goods_receipt_time)) * 1000)::double precision / 86400000 END AS receipt_to_invoice_days,
       CASE WHEN cohort_status = 'Eligible'
            THEN (extract(epoch FROM (clear_time - invoice_receipt_time)) * 1000)::double precision / 86400000 END AS invoice_to_clear_days,
       CASE WHEN cohort_status = 'Eligible'
            THEN (extract(epoch FROM (clear_time - create_time)) * 1000)::double precision / 86400000 END AS total_cycle_days
FROM classified;

ALTER TABLE case_metrics ADD PRIMARY KEY (case_id);
ALTER TABLE case_metrics ADD CONSTRAINT eligible_binary CHECK (eligible IN (0, 1));
ALTER TABLE case_metrics ADD CONSTRAINT eligible_duration_contract CHECK (
    (eligible = 1 AND po_to_receipt_days >= 0 AND receipt_to_invoice_days >= 0
                  AND invoice_to_clear_days >= 0 AND total_cycle_days >= 0
                  AND po_to_receipt_days IS NOT NULL AND receipt_to_invoice_days IS NOT NULL
                  AND invoice_to_clear_days IS NOT NULL AND total_cycle_days IS NOT NULL)
    OR
    (eligible = 0 AND po_to_receipt_days IS NULL AND receipt_to_invoice_days IS NULL
                  AND invoice_to_clear_days IS NULL AND total_cycle_days IS NULL)
);
CREATE INDEX case_metrics_spend_area_idx ON case_metrics (spend_area, eligible);
ANALYZE case_metrics;

CREATE VIEW stage_metrics AS
SELECT c.case_id, c.company, c.vendor, c.spend_area, s.stage, s.stage_days
FROM case_metrics c
CROSS JOIN LATERAL (VALUES
    ('PO to goods receipt', c.po_to_receipt_days),
    ('Goods receipt to invoice', c.receipt_to_invoice_days),
    ('Invoice to clearance', c.invoice_to_clear_days)
) AS s(stage, stage_days)
WHERE c.eligible = 1;

CREATE VIEW event_detail AS
SELECT case_id, company, vendor, spend_area, event_id, activity,
       iso_timestamp(event_time) AS event_timestamp, raw_timestamp,
       invalid_timestamp, outside_analysis_window
FROM scoped_events;
