"""Read-only package and source reconciliation checks using Python's standard library.

This verifies saved data and formulas, not Excel web recalculation or rendering.
"""
from pathlib import Path
import csv
import hashlib
import json
import math
import sys
import zipfile
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parent.parent
path = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "excel/Procurement_Analysis_Workbook.xlsx"
ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      "c": "http://schemas.openxmlformats.org/drawingml/2006/chart"}
with zipfile.ZipFile(path) as archive:
    assert archive.testzip() is None, "ZIP CRC error"
    parts = {name: archive.read(name) for name in archive.namelist()}
strings = []
if "xl/sharedStrings.xml" in parts:
    strings = ["".join(node.itertext()) for node in ET.fromstring(parts["xl/sharedStrings.xml"])]

def sheet(number):
    return ET.fromstring(parts[f"xl/worksheets/sheet{number}.xml"])

def cells(number):
    return {node.get("r"): node for node in sheet(number).findall(".//s:sheetData/s:row/s:c", ns)}

def value(node):
    text = node.findtext("s:v", default="", namespaces=ns)
    if node.get("t") == "s":
        return strings[int(text)]
    if node.get("t") == "inlineStr":
        return "".join(node.find("s:is", ns).itertext())
    if node.get("t") in ("str", "e"):
        return text
    return float(text) if text else None

for name, content in parts.items():
    if name.startswith("xl/worksheets/sheet") and name.endswith(".xml"):
        assert not ET.fromstring(content).findall('.//s:c[@t="e"]', ns), f"Saved cell error in {name}"
case_cells, sales_cells, scenario_cells, overview_cells = cells(3), cells(4), cells(2), cells(1)
with (root / "excel/data/case_index.csv").open(newline="", encoding="utf-8") as stream:
    cases = list(csv.DictReader(stream))
with (root / "excel/data/sales_eligible.csv").open(newline="", encoding="utf-8") as stream:
    sales = list(csv.DictReader(stream))
for row_number, row in enumerate(cases, 10):
    expected = [row["case_id"], row["spend_area"], int(row["eligible"]), int(row["event_count"]), row["cohort_status"]]
    assert [value(case_cells[f"{col}{row_number}"]) for col in "BCDEF"] == expected
for row_number, row in enumerate(sales, 10):
    expected = [row["case_id"], row["company"], row["vendor"]] + [float(row[field]) for field in ["po_to_receipt_days", "receipt_to_invoice_days", "invoice_to_clear_days", "total_cycle_days"]]
    assert [value(sales_cells[f"{col}{row_number}"]) for col in "BCDEFGH"] == expected
    scenario_row = row_number + 16
    actual = value(scenario_cells[f"F{scenario_row}"])
    assert math.isclose(actual, expected[6] - expected[4] * 0.1, abs_tol=1e-9)
    assert scenario_cells[f"F{scenario_row}"].find("s:f", ns) is not None
assert value(overview_cells["C10"]) == 15182
assert value(overview_cells["C11"]) == 5984
assert value(scenario_cells["D5"]) == "Receipt to invoice"
assert value(scenario_cells["D6"]) == 0.1
assert math.isclose(value(scenario_cells["D11"]), 51.91027777777778, abs_tol=1e-9)
tables = [ET.fromstring(content) for name, content in parts.items() if name.startswith("xl/tables/") and name.endswith(".xml")]
assert {(table.get("name"), table.get("ref")) for table in tables} == {("CaseIndex", "B9:F15191"), ("SalesCases", "B9:H1560")}
charts = [ET.fromstring(content) for name, content in parts.items() if "/charts/chart" in name and name.endswith(".xml")]
assert len(charts) == 2
for chart in charts:
    assert chart.findall(".//c:numRef/c:f", ns), "Chart lacks formula-bound values"
    assert chart.find('.//c:valAx/c:scaling/c:min[@val="0"]', ns) is not None, "Column chart must start at zero"
assert len(sheet(2).findall("s:dataValidations/s:dataValidation", ns)) == 2
assert sheet(3).find('s:hyperlinks/s:hyperlink[@ref="B7"]', ns) is not None
for number, header_row in [(2, 25), (3, 9), (4, 9)]:
    pane = sheet(number).find("s:sheetViews/s:sheetView/s:pane", ns)
    assert pane is not None and pane.get("ySplit") == str(header_row), "Detail header must remain frozen"
    assert float(pane.get("xSplit", "0")) == 0, "Frozen columns clip overflowing titles in native Excel web"
for number in range(1, 7):
    pane = sheet(number).find("s:sheetViews/s:sheetView/s:pane", ns)
    assert pane is None or float(pane.get("xSplit", "0")) == 0
# Formatting must follow actual content rather than extending control-panel columns
# beside thousands of table rows. Native Excel web flagged those cells as excess use.
blank_cells = 0
for number in range(1, 7):
    for node in cells(number).values():
        if all(node.find(f"s:{tag}", ns) is None for tag in ["v", "f", "is"]):
            blank_cells += 1
assert blank_cells < 1500, f"Unexpected empty-cell formatting growth: {blank_cells} cells"
styles = ET.fromstring(parts["xl/styles.xml"])
fonts = styles.findall("s:fonts/s:font", ns)
cell_styles = styles.findall("s:cellXfs/s:xf", ns)
used_styles = {0} | {int(node.get("s", "0")) for number in range(1, 7) for node in cells(number).values()}
font_names = {fonts[int(cell_styles[index].get("fontId", "0"))].find("s:name", ns).get("val") for index in used_styles}
assert font_names == {"Arial"}, f"Workbook fonts must be compatible with Excel web: {font_names}"
workbook = ET.fromstring(parts["xl/workbook.xml"])
calc = workbook.find("s:calcPr", ns)
assert calc is not None and calc.get("calcMode") == "autoNoTable" and calc.get("iterate") == "1"
report = {"status": "PASS", "xlsxSha256": hashlib.sha256(path.read_bytes()).hexdigest(), "xlsxBytes": path.stat().st_size,
          "caseRowsReconciled": len(cases), "salesRowsReconciled": len(sales), "scenarioRowsReconciled": len(sales),
          "nativeTables": len(tables), "formulaBoundCharts": len(charts), "emptyFormattedCells": blank_cells,
          "frozenColumns": 0, "fontFamily": "Arial", "nativeExcelWeb": "NOT_RUN"}
print(json.dumps(report, indent=2))
