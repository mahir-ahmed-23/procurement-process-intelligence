"""Apply the project theme name and add the source hyperlink in schema order.

This narrow package repair does not create or calculate workbook content.
All cells, formulas, tables and charts are authored with artifact-tool.
"""
from pathlib import Path
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

path = Path(sys.argv[1])
main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
rels = "http://schemas.openxmlformats.org/package/2006/relationships"
office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
ET.register_namespace("x", main)
ET.register_namespace("r", office)
with zipfile.ZipFile(path) as archive:
    payload = {item.filename: archive.read(item) for item in archive.infolist()}

# Keep theme colours, fonts and drawing definitions byte-for-byte intact.
theme = "xl/theme/theme1.xml"
payload[theme], renamed = re.subn(
    rb'(<a:(?:theme|clrScheme|fmtScheme)\b[^>]*? name=")[^"]*(")',
    rb'\1Procurement Process Intelligence\2',
    payload[theme],
)
if renamed != 3:
    raise ValueError("Expected the workbook theme, colour scheme and format scheme")

sheet_path = "xl/worksheets/sheet3.xml"
relationship_path = "xl/worksheets/_rels/sheet3.xml.rels"
sheet = ET.fromstring(payload[sheet_path])
existing = sheet.find(f"{{{main}}}hyperlinks")
if existing is not None:
    sheet.remove(existing)
links = ET.Element(f"{{{main}}}hyperlinks")
ET.SubElement(links, f"{{{main}}}hyperlink", {"ref": "B7", f"{{{office}}}id": "sourceDoi"})
# hyperlinks follows dataValidations and precedes print settings and drawings.
later = {"printOptions", "pageMargins", "pageSetup", "headerFooter", "rowBreaks",
         "colBreaks", "customProperties", "cellWatches", "ignoredErrors", "smartTags",
         "drawing", "legacyDrawing", "legacyDrawingHF", "picture", "oleObjects",
         "controls", "webPublishItems", "tableParts", "extLst"}
position = next((i for i, node in enumerate(sheet) if node.tag.split("}")[-1] in later), len(sheet))
sheet.insert(position, links)
relations = ET.fromstring(payload[relationship_path]) if relationship_path in payload else ET.Element(f"{{{rels}}}Relationships")
for node in list(relations):
    if node.get("Id") == "sourceDoi":
        relations.remove(node)
ET.SubElement(relations, f"{{{rels}}}Relationship", {
    "Id": "sourceDoi", "Type": office + "/hyperlink", "TargetMode": "External",
    "Target": "https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1",
})
payload[sheet_path] = ET.tostring(sheet, encoding="utf-8", xml_declaration=True)
payload[relationship_path] = ET.tostring(relations, encoding="utf-8", xml_declaration=True)
temporary = path.with_suffix(".tmp.xlsx")
with zipfile.ZipFile(temporary, "w", zipfile.ZIP_DEFLATED) as archive:
    for name, content in payload.items():
        archive.writestr(name, content)
temporary.replace(path)
print("Native source hyperlink added in worksheet schema order")
