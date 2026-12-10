/** Build a portable Tableau workbook from PostgreSQL outputs; no analytical ETL here. */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { deflateRawSync } from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const tableau = path.resolve(here, "..");
const root = path.resolve(tableau, "..");
const VERSION = "26.2";
const C = "textscan.procurement_cases";
const S = "textscan.procurement_stages";
const E = "textscan.procurement_events";
const colour = {
  ink: "#142A3B",
  teal: "#007F86",
  amber: "#B86E12",
  muted: "#536575",
  paper: "#F3F6F8",
  white: "#FFFFFF",
};
const xml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const tag = (name, attrs = {}, body = "") =>
  `<${name}${Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${xml(v)}"`)
    .join("")}${body === null ? "/>" : `>${body}</${name}>`}`;
const empty = (name, attrs = {}) => tag(name, attrs, null);
const bracket = (s) => `[${s.replaceAll("]", "]]")}]`;
const qualified = (ds, s) => `${bracket(ds)}.${bracket(s)}`;
const hash = (b) => createHash("sha256").update(b).digest("hex");

// RFC 4180 quoting, including commas, embedded newlines and escaped quotation marks.
function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = "",
    quote = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quote = false;
      else cell += ch;
    } else if (ch === '"') quote = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (quote) throw new Error("Unterminated CSV quotation");
  if (cell.length || row.length) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows.shift();
  if (!header || new Set(header).size !== header.length)
    throw new Error("Missing or duplicate CSV headers");
  return {
    header,
    rows: rows
      .filter((r) => r.length !== 1 || r[0] !== "")
      .map((r, i) => {
        if (r.length !== header.length)
          throw new Error(`CSV width mismatch at record ${i + 2}`);
        return Object.fromEntries(header.map((h, j) => [h, r[j]]));
      }),
  };
}

const rawCase = await fs.readFile(
  path.join(root, "data/processed/case_metrics.csv"),
);
const rawStage = await fs.readFile(
  path.join(root, "data/processed/stage_metrics.csv"),
);
const rawEvents = await fs.readFile(
  path.join(root, "data/processed/event_detail.csv"),
);
const cases = parseCSV(rawCase.toString("utf8"));
const stages = parseCSV(rawStage.toString("utf8"));
// Event history is packaged verbatim. Scan CSV boundaries without retaining
// hundreds of thousands of row objects just to obtain its header and count.
function csvMetadata(buffer) {
  let quoted = false,
    records = 0,
    headerEnd = -1;
  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i] === 34) {
      if (quoted && buffer[i + 1] === 34) i++;
      else quoted = !quoted;
    } else if (buffer[i] === 10 && !quoted) {
      records++;
      if (headerEnd < 0) headerEnd = i + 1;
    }
  }
  if (quoted || headerEnd < 0) throw new Error("Invalid event-detail CSV");
  if (buffer.at(-1) !== 10) records++;
  return {
    header: parseCSV(buffer.subarray(0, headerEnd).toString("utf8")).header,
    rowCount: records - 1,
  };
}
const events = csvMetadata(rawEvents);
const caseRequired = [
  "case_id",
  "company",
  "vendor",
  "spend_area",
  "item_category",
  "event_count",
  "create_count",
  "goods_receipt_count",
  "invoice_receipt_count",
  "clear_count",
  "change_event_count",
  "reversal_event_count",
  "other_financial_event_count",
  "invalid_timestamp_count",
  "create_timestamp",
  "goods_receipt_timestamp",
  "invoice_receipt_timestamp",
  "clear_timestamp",
  "cohort_status",
  "eligible",
  "po_to_receipt_days",
  "receipt_to_invoice_days",
  "invoice_to_clear_days",
  "total_cycle_days",
  "repeat_milestone_event_count",
];
const stageRequired = [
  "case_id",
  "company",
  "vendor",
  "spend_area",
  "stage",
  "stage_days",
];
for (const [table, required] of [
  [cases, caseRequired],
  [stages, stageRequired],
  [
    events,
    [
      "case_id",
      "event_id",
      "activity",
      "event_timestamp",
      "raw_timestamp",
      "invalid_timestamp",
      "outside_analysis_window",
    ],
  ],
])
  for (const key of required)
    if (!table.header.includes(key))
      throw new Error(`Missing required column: ${key}`);
if (!cases.rows.length || !stages.rows.length)
  throw new Error("Actual PostgreSQL outputs are required");
const eligible = cases.rows.filter((r) => r.eligible === "1");
if (!eligible.length) throw new Error("No eligible cases");
if (stages.rows.length !== eligible.length * 3)
  throw new Error("Stage rows do not reconcile to eligible items");
if (
  events.rowCount !==
  cases.rows.reduce((sum, row) => sum + Number(row.event_count), 0)
)
  throw new Error("Event history does not reconcile to case event counts");
const salesExamples = eligible.filter((row) => row.spend_area === "Sales");
const defaultCase = [...(salesExamples.length ? salesExamples : eligible)].sort(
  (a, b) => (a.case_id < b.case_id ? -1 : a.case_id > b.case_id ? 1 : 0),
)[0].case_id;
const spendAreas = [...new Set(cases.rows.map((r) => r.spend_area))].sort();
const stageNames = [...new Set(stages.rows.map((r) => r.stage))].sort();
if (stageNames.length !== 3)
  throw new Error(`Expected three stages, received ${stageNames.length}`);
const stageMapping = [
  { label: "PO to goods receipt", field: "po_to_receipt_days" },
  { label: "Goods receipt to invoice", field: "receipt_to_invoice_days" },
  { label: "Invoice to clearance", field: "invoice_to_clear_days" },
];
const labels = {
  case_id: "Purchase-order item",
  company: "Company",
  vendor: "Vendor",
  spend_area: "Spend area",
  item_category: "Item category",
  event_count: "Recorded events",
  create_count: "Creation events",
  goods_receipt_count: "Goods-receipt events",
  invoice_receipt_count: "Invoice-receipt events",
  clear_count: "Clearing events",
  change_event_count: "Change events",
  reversal_event_count: "Reversal events",
  invalid_timestamp_count: "Invalid timestamps",
  repeat_milestone_event_count: "Repeated milestone events",
  other_financial_event_count: "Other financial events",
  create_timestamp: "Creation timestamp",
  goods_receipt_timestamp: "Goods-receipt timestamp",
  invoice_receipt_timestamp: "Invoice-receipt timestamp",
  clear_timestamp: "Clearing timestamp",
  cohort_status: "Analysis cohort status",
  eligible: "Eligible items",
  po_to_receipt_days: "PO to receipt — days",
  receipt_to_invoice_days: "Receipt to invoice — days",
  invoice_to_clear_days: "Invoice to clearing — days",
  total_cycle_days: "Recorded cycle — days",
  stage: "Recorded interval",
  stage_days: "Elapsed calendar days",
  event_id: "Event ID (tie-break only)",
  activity: "Recorded activity",
  event_timestamp: "Recorded timestamp (zone not supplied)",
  raw_timestamp: "Source timestamp text",
  invalid_timestamp: "Invalid timestamp flag",
  outside_analysis_window: "Outside analysis window flag",
};
const isInt = (n) =>
  ["eligible", "invalid_timestamp", "outside_analysis_window"].includes(n) ||
  n.endsWith("_count");
const dataType = (n) =>
  isInt(n) ? "integer" : n.endsWith("_days") ? "real" : "string";
const rawColumns = (headers) =>
  headers.map((name) => ({
    name,
    caption: labels[name] || name,
    datatype: dataType(name),
    role: dataType(name) === "string" ? "dimension" : "measure",
  }));
const scopeCalc = {
  name: "Scope Match",
  caption: "Matches spend-area selection",
  datatype: "boolean",
  role: "dimension",
  formula:
    '[Parameters].[Parameter 4] = "All spend areas" OR [spend_area] = [Parameters].[Parameter 4]',
};
const caseCalcs = [
  {
    name: "Item Record",
    caption: "Purchase-order items",
    datatype: "integer",
    role: "measure",
    formula: "1",
  },
  {
    name: "Eligible Share",
    caption: "Eligible cohort share",
    datatype: "real",
    role: "measure",
    formula: "[eligible]",
    format: "p0.0%",
  },
  scopeCalc,
  {
    name: "Selected Case",
    caption: "Matches selected item",
    datatype: "boolean",
    role: "dimension",
    formula: "[case_id] = [Parameters].[Parameter 1]",
  },
  {
    name: "Scenario Stage Days",
    caption: "Selected interval — days",
    datatype: "real",
    role: "measure",
    formula: `CASE [Parameters].[Parameter 2] ${stageMapping.map((x) => `WHEN "${x.label}" THEN [${x.field}]`).join(" ")} END`,
  },
  {
    name: "Scenario Cycle Days",
    caption: "Scenario cycle — days",
    datatype: "real",
    role: "measure",
    formula:
      "[total_cycle_days] - [Scenario Stage Days] * [Parameters].[Parameter 3]",
  },
  {
    name: "Scenario Reduction Days",
    caption: "Assumed reduction — days",
    datatype: "real",
    role: "measure",
    formula: "[Scenario Stage Days] * [Parameters].[Parameter 3]",
  },
  {
    name: "Case Evidence",
    caption: "Selected item evidence",
    datatype: "string",
    role: "dimension",
    formula:
      '"Purchase-order item: " + [case_id] + CHAR(10) + "Analysis status: " + [cohort_status] + CHAR(10) + "Spend area: " + [spend_area] + CHAR(10) + "Company: " + [company] + " | Vendor: " + [vendor] + CHAR(10) + "Recorded events: " + STR([event_count]) + CHAR(10) + "Milestone counts (create / goods / invoice / clear): " + STR([create_count]) + " / " + STR([goods_receipt_count]) + " / " + STR([invoice_receipt_count]) + " / " + STR([clear_count]) + CHAR(10) + "Changes: " + STR([change_event_count]) + " | Reversals: " + STR([reversal_event_count]) + CHAR(10) + "Other financial events: " + STR([other_financial_event_count])',
  },
  {
    name: "Case Milestones",
    caption: "Recorded milestone timestamps",
    datatype: "string",
    role: "dimension",
    formula: [
      ["Created", "create"],
      ["Goods receipt", "goods_receipt"],
      ["Invoice receipt", "invoice_receipt"],
      ["Clearing", "clear"],
    ]
      .map(
        ([label, field]) =>
          `"${label}: " + (IF [${field}_count] = 1 THEN IFNULL([${field}_timestamp], "Invalid or unavailable") ELSE "Not unique (" + STR([${field}_count]) + " events)" END)`,
      )
      .join(" + CHAR(10) + "),
  },
];
const stageCalcs = [
  scopeCalc,
  {
    name: "Selected Case",
    caption: "Matches selected item",
    datatype: "boolean",
    role: "dimension",
    formula: "[case_id] = [Parameters].[Parameter 1]",
  },
];
const eventCalcs = [
  {
    name: "Selected Case",
    caption: "Matches selected item",
    datatype: "boolean",
    role: "dimension",
    formula: "[case_id] = [Parameters].[Parameter 1]",
  },
  {
    name: "Event Detail",
    caption: "Recorded activity and timestamp flags",
    datatype: "string",
    role: "dimension",
    formula:
      '[activity] + IF [invalid_timestamp] = 1 THEN " | INVALID source timestamp: " + IFNULL([raw_timestamp],"Missing") ELSE "" END + IF [outside_analysis_window] = 1 THEN " | OUTSIDE analysis window" ELSE "" END',
  },
];
const defs = new Map([
  [C, [...rawColumns(cases.header), ...caseCalcs]],
  [S, [...rawColumns(stages.header), ...stageCalcs]],
  [E, [...rawColumns(events.header), ...eventCalcs]],
]);
const definition = (ds, field) => {
  const d = defs.get(ds).find((c) => c.name === field);
  if (!d) throw new Error(`Unknown field ${ds}/${field}`);
  return d;
};
function column(d) {
  const attrs = {
    name: bracket(d.name),
    caption: d.caption,
    datatype: d.datatype,
    role: d.role,
    type: d.role === "measure" ? "quantitative" : "nominal",
  };
  if (d.datatype === "real") attrs["default-format"] = d.format || "n0.0";
  if (d.datatype === "integer" && d.role === "measure")
    attrs["default-format"] = "n#,##0";
  return tag(
    "column",
    attrs,
    d.formula
      ? empty("calculation", { class: "tableau", formula: d.formula })
      : "",
  );
}
function source(ds, caption, file, headers) {
  const conn = tag(
    "connection",
    {
      class: "textscan",
      directory: "Data",
      filename: file,
      password: "",
      server: "",
    },
    tag(
      "relation",
      {
        name: file,
        table: bracket(file.replace(".csv", "#csv")),
        type: "table",
      },
      tag(
        "columns",
        {
          "character-set": "UTF-8",
          header: "yes",
          locale: "en_US",
          separator: ",",
          quoting: "double",
        },
        headers
          .map((n, i) =>
            empty("column", { datatype: dataType(n), name: n, ordinal: i }),
          )
          .join(""),
      ),
    ),
  );
  return tag(
    "datasource",
    { caption, inline: "true", name: ds, version: VERSION },
    conn +
      empty("aliases", { enabled: "yes" }) +
      defs.get(ds).map(column).join(""),
  );
}
const parameterDefs = [
  {
    name: "Parameter 1",
    caption: "Purchase-order item ID",
    datatype: "string",
    domain: "any",
    value: `"${defaultCase}"`,
  },
  {
    name: "Parameter 2",
    caption: "Interval to improve (assumption)",
    datatype: "string",
    domain: "list",
    value: '"Goods receipt to invoice"',
    members: stageMapping.map((x) => x.label),
  },
  {
    name: "Parameter 3",
    caption: "Assumed elapsed-time reduction",
    datatype: "real",
    domain: "range",
    value: "0.10",
    format: "p0%",
    range: { min: "0", max: "0.5", granularity: "0.05" },
  },
  {
    name: "Parameter 4",
    caption: "Spend area",
    datatype: "string",
    domain: "list",
    value: '"All spend areas"',
    members: ["All spend areas", ...spendAreas],
  },
];
const parameterColumn = (p) =>
  tag(
    "column",
    {
      name: bracket(p.name),
      caption: p.caption,
      datatype: p.datatype,
      "param-domain-type": p.domain,
      role: "measure",
      type: p.datatype === "string" ? "nominal" : "quantitative",
      value: p.value,
      ...(p.format ? { "default-format": p.format } : {}),
    },
    empty("calculation", { class: "tableau", formula: p.value }) +
      (p.range ? empty("range", p.range) : "") +
      (p.members
        ? tag(
            "members",
            {},
            p.members
              .map((v) => empty("member", { value: JSON.stringify(v) }))
              .join(""),
          )
        : ""),
  );
const parameters = tag(
  "datasource",
  {
    name: "Parameters",
    hasconnection: "false",
    inline: "true",
    version: VERSION,
  },
  parameterDefs.map(parameterColumn).join(""),
);
const prefix = {
  None: "none",
  Sum: "sum",
  Avg: "avg",
  Median: "med",
  CountD: "ctd",
  Min: "min",
  Max: "max",
  Attr: "attr",
};
function instance(ds, field, agg) {
  const d = definition(ds, field);
  const type =
    agg === "None" || (agg === "Attr" && d.datatype === "string")
      ? "nominal"
      : "quantitative";
  return {
    ds,
    field,
    agg,
    type,
    name: `${prefix[agg]}:${field}:${type === "nominal" ? "n" : "q"}k`,
  };
}
const ref = (i) => qualified(i.ds, i.name);
const run = (text, size = 11, bold = false, color = colour.ink) =>
  tag(
    "formatted-text",
    {},
    tag(
      "run",
      { fontname: "Arial", fontsize: size, bold, fontcolor: color },
      xml(text),
    ),
  );
const uuid = (name) =>
  `{${createHash("sha256")
    .update(name)
    .digest("hex")
    .slice(0, 32)
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5")
    .toUpperCase()}}`;
const worksheets = [];
const specs = [];
function sheet({
  name,
  ds = C,
  row = [],
  col = [],
  text = [],
  color = [],
  detail = [],
  tooltip = [],
  filter = ["Scope Match"],
  sort = null,
  mark = "Bar",
  caption = "",
  fontSize = 11,
}) {
  const ins = [];
  const get = (spec) => {
    const i = instance(ds, ...spec);
    if (!ins.some((x) => x.name === i.name)) ins.push(i);
    return i;
  };
  const rr = row.map(get),
    cc = col.map(get),
    tt = text.map(get),
    co = color.map(get),
    dd = detail.map(get),
    tips = tooltip.map(get),
    ff = filter.map((f) => get([f, "None"]));
  if (sort) {
    get(sort.by);
    get(sort.on);
  }
  const fields = [...new Set(ins.map((i) => i.field))];
  // Include raw fields and calculated-field dependencies for editable, self-contained sheets.
  const dep = tag(
    "datasource-dependencies",
    { datasource: ds },
    defs.get(ds).map(column).join("") +
      ins
        .map((i) =>
          empty("column-instance", {
            column: bracket(i.field),
            derivation: i.agg,
            name: bracket(i.name),
            pivot: "key",
            type: i.type,
          }),
        )
        .join(""),
  );
  const pdep = tag(
    "datasource-dependencies",
    { datasource: "Parameters" },
    parameterDefs.map(parameterColumn).join(""),
  );
  const filters = ff
    .map((i) =>
      tag(
        "filter",
        { class: "categorical", column: ref(i) },
        empty("groupfilter", {
          function: "member",
          level: bracket(i.name),
          member: "true",
          "user:ui-enumeration": "inclusive",
          "user:ui-marker": "enumerate",
        }),
      ),
    )
    .join("");
  const sorting = sort
    ? empty("computed-sort", {
        column: ref(get(sort.on)),
        direction: "DESC",
        using: ref(get(sort.by)),
      })
    : "";
  const view = tag(
    "view",
    {},
    tag(
      "datasources",
      {},
      empty("datasource", { name: ds }) +
        empty("datasource", { name: "Parameters" }),
    ) +
      dep +
      pdep +
      sorting +
      filters +
      empty("aggregation", { value: "true" }),
  );
  const enc = tag(
    "encodings",
    {},
    tt.map((i) => empty("text", { column: ref(i) })).join("") +
      co.map((i) => empty("color", { column: ref(i) })).join("") +
      dd.map((i) => empty("lod", { column: ref(i) })).join("") +
      tips.map((i) => empty("tooltip", { column: ref(i) })).join(""),
  );
  const style = tag(
    "style",
    {},
    tag(
      "style-rule",
      { element: "mark" },
      empty("format", { attr: "mark-color", value: colour.teal }) +
        empty("format", { attr: "font-family", value: "Arial" }) +
        empty("format", { attr: "font-size", value: fontSize }) +
        empty("format", { attr: "color", value: colour.ink }) +
        empty("format", { attr: "mark-labels-show", value: "true" }),
    ),
  );
  const pane = tag(
    "panes",
    {},
    tag(
      "pane",
      { id: "0", "selection-relaxation-option": "selection-relaxation-allow" },
      tag("view", {}, empty("breakdown", { value: "auto" })) +
        empty("mark", { class: mark }) +
        enc +
        style,
    ),
  );
  const table = tag(
    "table",
    {},
    view +
      empty("style") +
      pane +
      tag(
        "rows",
        {},
        rr.length > 1
          ? "(" + rr.map(ref).join(" / ") + ")"
          : rr.map(ref).join(""),
      ) +
      tag(
        "cols",
        {},
        cc.length > 1
          ? "(" + cc.map(ref).join(" / ") + ")"
          : cc.map(ref).join(""),
      ),
  );
  const layout = tag(
    "layout-options",
    {},
    tag("title", {}, run(name, 12, true)) +
      tag("caption", {}, run(caption, 10, false, colour.muted)),
  );
  worksheets.push(
    tag(
      "worksheet",
      { name },
      layout + table + empty("simple-id", { uuid: uuid("sheet:" + name) }),
    ),
  );
  specs.push({ name, ds, fields, instances: ins, filter, caption });
}

sheet({
  name: "Items in scope",
  text: [["case_id", "CountD"]],
  mark: "Text",
  fontSize: 30,
  caption:
    "Purchase-order items in the selected spend area; the analysis scope is 3-way match, invoice after goods receipt.",
});
sheet({
  name: "Eligible items",
  text: [["eligible", "Sum"]],
  mark: "Text",
  fontSize: 30,
  caption:
    "Items passing the documented single-milestone, ordering and timestamp rules.",
});
sheet({
  name: "Eligible cohort share",
  text: [["Eligible Share", "Avg"]],
  mark: "Text",
  fontSize: 30,
  caption: "Eligible items divided by all items in the selected spend area.",
});
sheet({
  name: "Median recorded cycle — days",
  text: [["total_cycle_days", "Median"]],
  mark: "Text",
  fontSize: 30,
  caption:
    "Median elapsed calendar days from creation to clearing, eligible cohort only.",
});
sheet({
  name: "Cohort coverage",
  row: [["cohort_status", "None"]],
  col: [["case_id", "CountD"]],
  text: [["case_id", "CountD"]],
  sort: { on: ["cohort_status", "None"], by: ["case_id", "CountD"] },
  caption:
    "Disjoint exclusion reasons use the documented precedence. Excluded cases remain visible.",
});
sheet({
  name: "Cycle by spend area",
  row: [["spend_area", "None"]],
  col: [["total_cycle_days", "Median"]],
  text: [["total_cycle_days", "Median"]],
  tooltip: [["eligible", "Sum"]],
  sort: { on: ["spend_area", "None"], by: ["total_cycle_days", "Median"] },
  caption:
    "Eligible items only. The eligible item count is included with each mark; small groups require care.",
});
sheet({
  name: "Eligible volume by spend area",
  row: [["spend_area", "None"]],
  col: [["eligible", "Sum"]],
  text: [["eligible", "Sum"]],
  sort: { on: ["spend_area", "None"], by: ["eligible", "Sum"] },
  caption:
    "Count of eligible purchase-order items. The spend-area selector applies here.",
});
sheet({
  name: "Median elapsed days by interval",
  ds: S,
  row: [["stage", "None"]],
  col: [["stage_days", "Median"]],
  text: [["stage_days", "Median"]],
  sort: { on: ["stage", "None"], by: ["stage_days", "Median"] },
  caption:
    "Elapsed calendar days between recorded milestones. These are not measured labour hours or approval times.",
});
sheet({
  name: "Interval by spend area",
  ds: S,
  row: [["spend_area", "None"]],
  col: [["stage", "None"]],
  text: [["stage_days", "Median"]],
  color: [["stage_days", "Median"]],
  mark: "Square",
  caption:
    "Median elapsed days by interval and spend area. Each eligible item contributes one observation per interval.",
});
sheet({
  name: "Eligible observations per interval",
  ds: S,
  row: [["stage", "None"]],
  col: [["case_id", "CountD"]],
  text: [["case_id", "CountD"]],
  caption:
    "Each eligible item appears once in each interval; the denominators should match.",
});
sheet({
  name: "Measured median cycle — days",
  text: [["total_cycle_days", "Median"]],
  mark: "Text",
  fontSize: 30,
  caption: "Measured median for the currently selected spend area.",
});
sheet({
  name: "Scenario median cycle — days",
  text: [["Scenario Cycle Days", "Median"]],
  mark: "Text",
  fontSize: 30,
  caption:
    "Median of per-item scenario cycles, not a sum of stage medians. An assumption, not a forecast.",
});
sheet({
  name: "Mean assumed reduction per item — days",
  text: [["Scenario Reduction Days", "Avg"]],
  mark: "Text",
  fontSize: 30,
  caption:
    "Mean calendar-day reduction implied by the selected stage and percentage. Not staff time or financial savings.",
});
sheet({
  name: "Scenario by spend area",
  row: [["spend_area", "None"]],
  col: [["Scenario Cycle Days", "Median"]],
  text: [["Scenario Cycle Days", "Median"]],
  sort: { on: ["spend_area", "None"], by: ["Scenario Cycle Days", "Median"] },
  caption:
    "Scenario applies to each eligible item before taking the median. Other intervals are held constant.",
});
sheet({
  name: "Selected item evidence",
  text: [["Case Evidence", "Attr"]],
  mark: "Text",
  filter: ["Selected Case"],
  fontSize: 12,
  caption:
    "Lookup is independent of the spend-area selector. An unknown ID produces no mark.",
});
sheet({
  name: "Selected item milestones",
  text: [["Case Milestones", "Attr"]],
  mark: "Text",
  filter: ["Selected Case"],
  fontSize: 12,
  caption:
    "Timestamp shown only for a unique recorded milestone. Repeated events remain excluded from cycle metrics and are visible in the full event history. See the data dictionary for timezone handling.",
});
sheet({
  name: "Selected item intervals",
  ds: S,
  row: [["stage", "None"]],
  col: [["stage_days", "Sum"]],
  text: [["stage_days", "Sum"]],
  filter: ["Selected Case"],
  caption:
    "Intervals appear only for eligible items. Excluded items retain the evidence and exclusion status above.",
});
sheet({
  name: "Selected item event history",
  ds: E,
  row: [
    ["event_timestamp", "None"],
    ["event_id", "None"],
  ],
  text: [["Event Detail", "Attr"]],
  mark: "Text",
  filter: ["Selected Case"],
  caption:
    "Every recorded event for the selected item, including excluded cases. Equal timestamps do not prove causal order; event ID is a deterministic display tie-break only.",
});

let zoneID = 0;
const dashboards = [];
const dashSpecs = [];
function z(attrs, body = "", bg = colour.white) {
  return tag(
    "zone",
    { id: ++zoneID, ...attrs },
    body +
      tag(
        "zone-style",
        {},
        empty("format", { attr: "background-color", value: bg }) +
          empty("format", { attr: "border-style", value: "none" }) +
          empty("format", { attr: "margin", value: "8" }),
      ),
  );
}
function textZone(
  text,
  x,
  y,
  w,
  h,
  size = 11,
  bold = false,
  bg = colour.white,
  color = colour.ink,
) {
  return z({ "type-v2": "text", x, y, w, h }, run(text, size, bold, color), bg);
}
function visual(name, x, y, w, h) {
  return z({
    "type-v2": "visual",
    name,
    x,
    y,
    w,
    h,
    "show-title": "true",
    "show-caption": "false",
    "alt-text": specs.find((s) => s.name === name).caption,
  });
}
function param(p, x, y, w, h, mode = "compact") {
  return z({
    "type-v2": "paramctrl",
    param: `[Parameters].[Parameter ${p}]`,
    x,
    y,
    w,
    h,
    mode,
  });
}
function dashboard(name, title, subtitle, zones, names, height = 940) {
  const header =
    textZone(title, 20, 16, 1160, 48, 24, true, colour.ink, colour.white) +
    textZone(subtitle, 20, 70, 1160, 58, 11, false, colour.paper, colour.muted);
  const footer = textZone(
    `Mahir Ahmed | BPI Challenge 2019: 251,734 items / 1,595,923 events | This project: ${cases.rows.length.toLocaleString("en-US")} invoice-after-GR items | Independent portfolio analysis`,
    20,
    height - 43,
    1160,
    28,
    9,
    false,
    colour.paper,
    colour.muted,
  );
  const body =
    tag("layout-options", {}, tag("title", {}, run(title, 20, true))) +
    tag(
      "style",
      {},
      tag(
        "style-rule",
        { element: "dashboard" },
        empty("format", { attr: "background-color", value: colour.paper }),
      ),
    ) +
    empty("size", {
      "sizing-mode": "fixed",
      minwidth: 1200,
      maxwidth: 1200,
      minheight: height,
      maxheight: height,
    }) +
    tag(
      "datasources",
      {},
      empty("datasource", { name: C }) +
        empty("datasource", { name: S }) +
        empty("datasource", { name: E }) +
        empty("datasource", { name: "Parameters" }),
    ) +
    tag("zones", { "is-pixels": "true" }, header + zones + footer) +
    empty("simple-id", { uuid: uuid("dashboard:" + name) });
  dashboards.push(tag("dashboard", { name }, body));
  dashSpecs.push({ name, names, width: 1200, height });
}
// Allocate readable row heights instead of squeezing all spend areas into a card.
const areaHeight = Math.max(280, spendAreas.length * 26 + 65);
const overviewLowerY = 354 + areaHeight + 14;
const intervalHeatHeight = Math.max(330, spendAreas.length * 26 + 70);
const caseLookupY = 348 + areaHeight + 14;
dashboard(
  "01 | Purchasing overview",
  "Where does the purchasing journey slow down?",
  "Start with cohort coverage. Cycle metrics use the eligible single-milestone cohort; excluded items stay visible. Select a spend area to focus the analysis.",
  param(4, 20, 136, 370, 66) +
    visual("Items in scope", 20, 214, 280, 126) +
    visual("Eligible items", 310, 214, 280, 126) +
    visual("Eligible cohort share", 600, 214, 280, 126) +
    visual("Median recorded cycle — days", 890, 214, 290, 126) +
    visual("Cohort coverage", 20, 354, 560, areaHeight) +
    visual("Cycle by spend area", 600, 354, 580, areaHeight) +
    visual(
      "Eligible volume by spend area",
      20,
      overviewLowerY,
      560,
      areaHeight,
    ) +
    textZone(
      "HOW TO READ THIS\n1. Check coverage before comparing cycle times.\n2. Read a median together with its eligible item count.\n3. Use Interval analysis to locate the longer recorded gaps.\n4. Use Scenario and evidence to test an assumption and inspect one item.\n5. Blank cycle values mean no eligible observations.\n\nRepeated milestones may be legitimate partial receipts or invoices. They are not automatically rework.",
      600,
      overviewLowerY,
      580,
      areaHeight,
      12,
    ),
  [
    "Items in scope",
    "Eligible items",
    "Eligible cohort share",
    "Median recorded cycle — days",
    "Cohort coverage",
    "Cycle by spend area",
    "Eligible volume by spend area",
  ],
  overviewLowerY + areaHeight + 60,
);
dashboard(
  "02 | Interval analysis",
  "Locate the longer recorded intervals",
  "Compare elapsed calendar days between recorded milestones. This log does not provide a complete approval workflow, staff effort, payment terms or the cause of an elapsed interval.",
  param(4, 20, 136, 370, 66) +
    visual("Median elapsed days by interval", 20, 214, 720, 250) +
    visual("Eligible observations per interval", 760, 214, 420, 250) +
    visual("Interval by spend area", 20, 480, 1160, intervalHeatHeight) +
    textZone(
      "ANALYTICAL LIMIT\nA longer interval is a signal for investigation. Contractual terms, batching, partial deliveries and data recording practices may explain it. Confirm the cause with a process owner before proposing a change.",
      20,
      496 + intervalHeatHeight,
      1160,
      58,
      10,
    ),
  [
    "Median elapsed days by interval",
    "Eligible observations per interval",
    "Interval by spend area",
  ],
  610 + intervalHeatHeight,
);
dashboard(
  "03 | Scenario and evidence",
  "Test a proposed change, then inspect the evidence",
  "The scenario reduces one recorded interval for every eligible item by an assumed percentage. It is not a forecast, a causal estimate, or a labour-cost saving.",
  param(4, 20, 136, 370, 64) +
    param(2, 410, 136, 370, 64) +
    param(3, 800, 136, 380, 64, "slider") +
    visual("Measured median cycle — days", 20, 212, 370, 122) +
    visual("Scenario median cycle — days", 410, 212, 370, 122) +
    visual("Mean assumed reduction per item — days", 800, 212, 380, 122) +
    visual("Scenario by spend area", 20, 348, 1160, areaHeight) +
    param(1, 20, caseLookupY, 430, 66, "type_in") +
    textZone(
      "ITEM LOOKUP\nEnter an exact ID from case_metrics.csv. Lookup ignores the spend-area selector. Excluded items have no interval bars. A milestone timestamp is shown only when that milestone is unique.",
      470,
      caseLookupY,
      710,
      66,
      10,
    ) +
    visual("Selected item evidence", 20, caseLookupY + 80, 560, 194) +
    visual("Selected item milestones", 600, caseLookupY + 80, 580, 194) +
    visual("Selected item intervals", 20, caseLookupY + 288, 1160, 208),
  [
    "Measured median cycle — days",
    "Scenario median cycle — days",
    "Mean assumed reduction per item — days",
    "Scenario by spend area",
    "Selected item evidence",
    "Selected item milestones",
    "Selected item intervals",
  ],
  caseLookupY + 558,
);
dashboard(
  "04 | Recorded event history",
  "Inspect every recorded event for one item",
  "Complex and excluded items remain visible. Rows use recorded timestamp, then event ID for consistent display. Equal timestamps do not establish causal order. Scroll within the table for longer cases.",
  param(1, 20, 136, 430, 66, "type_in") +
    textZone(
      "The item selection is shared with Scenario and evidence. This history ignores the spend-area filter and retains events outside the analytical date window.",
      470,
      136,
      710,
      66,
      11,
    ) +
    visual("Selected item evidence", 20, 216, 1160, 180) +
    visual("Selected item event history", 20, 412, 1160, 700),
  ["Selected item evidence", "Selected item event history"],
  1170,
);

const windows = tag(
  "windows",
  { "source-height": "30" },
  dashSpecs
    .map((d) =>
      tag(
        "window",
        { class: "dashboard", maximized: "true", name: d.name },
        tag(
          "viewpoints",
          {},
          d.names
            .map((n) =>
              n === "Selected item event history"
                ? tag(
                    "viewpoint",
                    { name: n },
                    empty("zoom", { type: "fit-width" }),
                  )
                : empty("viewpoint", { name: n }),
            )
            .join(""),
        ) + empty("active", { id: "-1" }),
      ),
    )
    .join("") +
    specs
      .map((s) =>
        tag(
          "window",
          { class: "worksheet", name: s.name, hidden: "true" },
          empty("cards") +
            tag(
              "viewpoint",
              {},
              empty("zoom", {
                type:
                  s.name === "Selected item event history"
                    ? "fit-width"
                    : "entire-view",
              }),
            ),
        ),
      )
      .join(""),
);
const wb =
  '<?xml version="1.0" encoding="utf-8"?>\n' +
  tag(
    "workbook",
    {
      "original-version": VERSION,
      "source-build": "0.0.0 (0000.0.0.0)",
      "source-platform": "mac",
      version: VERSION,
      locale: "en_US",
      "xmlns:user": "http://www.tableausoftware.com/xml/user",
    },
    tag("document-format-change-manifest", {}, empty("ManifestByVersion")) +
      tag(
        "preferences",
        {},
        empty("preference", { name: "ui.encoding.shelf.height", value: "24" }) +
          empty("preference", { name: "ui.shelf.height", value: "26" }),
      ) +
      tag(
        "datasources",
        {},
        parameters +
          source(
            C,
            "Purchasing items | PostgreSQL output",
            "case_metrics.csv",
            cases.header,
          ) +
          source(
            S,
            "Recorded intervals | PostgreSQL output",
            "stage_metrics.csv",
            stages.header,
          ) +
          source(
            E,
            "Recorded event history | PostgreSQL output",
            "event_detail.csv",
            events.header,
          ),
      ) +
      tag("worksheets", {}, worksheets.join("")) +
      tag("dashboards", {}, dashboards.join("")) +
      windows +
      tag(
        "explain-data",
        {
          "enabled-for-viewer": "false",
          "extreme-values-enabled-for-all": "false",
        },
        empty("explanation-types"),
      ),
  );
// Line-separated XML keeps native definitions inspectable in GitHub.
const pretty = wb.replaceAll("><", ">\n<") + "\n";
await fs.mkdir(path.join(tableau, "Data"), { recursive: true });
await fs.writeFile(path.join(tableau, "Data/case_metrics.csv"), rawCase);
await fs.writeFile(path.join(tableau, "Data/stage_metrics.csv"), rawStage);
await fs.writeFile(path.join(tableau, "Data/event_detail.csv"), rawEvents);
await fs.writeFile(
  path.join(tableau, "Procurement_Process_Intelligence.twb"),
  pretty,
);

// Minimal deterministic ZIP writer (stored timestamps, DEFLATE); TWBX is a ZIP package.
function crc32(b) {
  let c = 0xffffffff;
  for (const v of b) {
    c ^= v;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function zip(entries) {
  const chunks = [],
    central = [];
  let offset = 0;
  for (const [name, b] of entries) {
    const n = Buffer.from(name),
      compressed = deflateRawSync(b, { level: 9 }),
      crc = crc32(b);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x800, 6);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(0, 10);
    h.writeUInt16LE(0x5d89, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(compressed.length, 18);
    h.writeUInt32LE(b.length, 22);
    h.writeUInt16LE(n.length, 26);
    chunks.push(h, n, compressed);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x800, 8);
    c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12);
    c.writeUInt16LE(0x5d89, 14);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(compressed.length, 20);
    c.writeUInt32LE(b.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, n);
    offset += h.length + n.length + compressed.length;
  }
  const cd = Buffer.concat(central),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, end]);
}
const pack = zip([
  ["Procurement_Process_Intelligence.twb", Buffer.from(pretty)],
  ["Data/case_metrics.csv", rawCase],
  ["Data/stage_metrics.csv", rawStage],
  ["Data/event_detail.csv", rawEvents],
]);
await fs.writeFile(
  path.join(tableau, "Procurement_Process_Intelligence.twbx"),
  pack,
);
const manifest = {
  target_tableau: "2026.2 or newer",
  authoring_method: "Native TWB XML; not yet rendered in Tableau",
  case_rows: cases.rows.length,
  eligible_rows: eligible.length,
  stage_rows: stages.rows.length,
  event_rows: events.rowCount,
  default_case_id: defaultCase,
  default_case_selection: salesExamples.length
    ? "Lexicographically first eligible Sales item"
    : "Lexicographically first eligible item",
  spend_areas: spendAreas,
  stage_values: stageNames,
  dashboards: dashSpecs,
  worksheets: specs.map(({ name, caption }) => ({ name, caption })),
  files: {
    "Data/case_metrics.csv": hash(rawCase),
    "Data/stage_metrics.csv": hash(rawStage),
    "Data/event_detail.csv": hash(rawEvents),
    "Procurement_Process_Intelligence.twb": hash(pretty),
    "Procurement_Process_Intelligence.twbx": hash(pack),
  },
};
await fs.writeFile(
  path.join(tableau, "build-manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    workbook: "tableau/Procurement_Process_Intelligence.twbx",
    caseRows: cases.rows.length,
    eligibleRows: eligible.length,
    stageRows: stages.rows.length,
    dashboards: dashSpecs.length,
    worksheets: specs.length,
    defaultCase,
    packageBytes: pack.length,
  }),
);
