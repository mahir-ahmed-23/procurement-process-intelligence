-- The runner creates and selects a dedicated, project-owned schema first.
-- Keep source fields as text: identifiers are not numbers, and invalid dates
-- must remain observable rather than disappearing during import.
CREATE TABLE raw_events (
    source_row bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id text NOT NULL UNIQUE CHECK (event_id <> ''),
    spend_area text,
    company text,
    document_type text,
    sub_spend_area text,
    purchasing_document text,
    document_category text,
    vendor text,
    item_type text,
    item_category text,
    spend_classification text,
    source_system text,
    vendor_name text,
    gr_based_invoice_verification text,
    item text,
    case_id text NOT NULL CHECK (case_id <> ''),
    goods_receipt text,
    event_user text,
    resource text,
    activity text NOT NULL CHECK (activity <> ''),
    cumulative_net_worth text,
    raw_timestamp text
);

CREATE FUNCTION parse_source_timestamp(value text)
RETURNS timestamp without time zone
LANGUAGE plpgsql IMMUTABLE STRICT PARALLEL UNSAFE
AS $$
BEGIN
    -- to_timestamp() can repair malformed dates. Require exact source syntax
    -- and construct a real calendar date instead. No timezone is inferred.
    IF value !~ '^[0-9]{2}-[0-9]{2}-[0-9]{4} [0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}$'
       OR substring(value, 7, 4)::integer = 0
       OR substring(value, 12, 2)::integer > 23
       OR substring(value, 15, 2)::integer > 59
       OR substring(value, 18, 2)::integer > 59 THEN
        RETURN NULL;
    END IF;
    RETURN make_timestamp(
        substring(value, 7, 4)::integer,
        substring(value, 4, 2)::integer,
        substring(value, 1, 2)::integer,
        substring(value, 12, 2)::integer,
        substring(value, 15, 2)::integer,
        substring(value, 18, 6)::double precision
    );
EXCEPTION WHEN datetime_field_overflow OR invalid_datetime_format THEN
    RETURN NULL;
END;
$$;

CREATE FUNCTION iso_timestamp(value timestamp without time zone)
RETURNS text LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
RETURN to_char(value, 'YYYY-MM-DD"T"HH24:MI:SS.MS');
