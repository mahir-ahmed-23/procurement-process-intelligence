import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.*;
import java.util.zip.*;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.SchemaFactory;
import javax.xml.xpath.*;
import org.w3c.dom.*;
import org.w3c.dom.ls.*;
import org.xml.sax.*;

/** Offline, dependency-free structural checks. This is not a Tableau renderer. */
class ValidateWorkbook {
  static final String USER_NS = "http://www.tableausoftware.com/xml/user";
  static final String XML_NS = "http://www.w3.org/XML/1998/namespace";
  static final String SCHEMA_SHA256 =
      "ff330e7df790e1479c75fe364a610202aafa2d691872f77bc7c991aed0b3a733";
  static final List<String> errors = new ArrayList<>();
  static final XPath xp = XPathFactory.newInstance().newXPath();
  static int checks = 0;

  static void check(boolean ok, String message) {
    checks++;
    if (!ok) errors.add(message);
  }

  static List<Element> select(Node node, String expression) throws Exception {
    NodeList list = (NodeList) xp.evaluate(expression, node, XPathConstants.NODESET);
    List<Element> result = new ArrayList<>();
    for (int i = 0; i < list.getLength(); i++) result.add((Element) list.item(i));
    return result;
  }

  static String sha(byte[] bytes) throws Exception {
    return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
  }

  static String unbracket(String s) {
    return s.startsWith("[") && s.endsWith("]")
        ? s.substring(1, s.length() - 1).replace("]]", "]")
        : s;
  }

  static String quote(String s) {
    return "\""
        + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r")
        + "\"";
  }

  static String arr(Collection<String> a) {
    return "[" + String.join(",", a.stream().map(ValidateWorkbook::quote).toList()) + "]";
  }

  static List<String> csvHeader(byte[] bytes) {
    String s = new String(bytes, StandardCharsets.UTF_8).replaceFirst("^\uFEFF", "");
    List<String> out = new ArrayList<>();
    StringBuilder cell = new StringBuilder();
    boolean quoted = false;
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (quoted) {
        if (c == '"' && i + 1 < s.length() && s.charAt(i + 1) == '"') {
          cell.append('"');
          i++;
        } else if (c == '"') quoted = false;
        else cell.append(c);
      } else if (c == '"') quoted = true;
      else if (c == ',') {
        out.add(cell.toString());
        cell.setLength(0);
      } else if (c == '\n') {
        out.add(cell.toString().replaceFirst("\r$", ""));
        return out;
      } else cell.append(c);
    }
    out.add(cell.toString());
    return out;
  }

  static Document parse(Path file) throws Exception {
    var f = DocumentBuilderFactory.newInstance();
    f.setNamespaceAware(true);
    f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
    f.setFeature("http://xml.org/sax/features/external-general-entities", false);
    f.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
    f.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
    f.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
    return f.newDocumentBuilder().parse(file.toFile());
  }

  static String extensionSchema(String ns) {
    if (USER_NS.equals(ns))
      return "<xs:schema xmlns:xs=\"http://www.w3.org/2001/XMLSchema\" targetNamespace=\""
          + USER_NS
          + "\"><xs:attributeGroup name=\"UserAttributes-AG\"><xs:anyAttribute namespace=\"##any\""
          + " processContents=\"lax\"/></xs:attributeGroup><xs:element"
          + " name=\"localizable\"><xs:complexType><xs:anyAttribute namespace=\"##any\""
          + " processContents=\"lax\"/></xs:complexType></xs:element></xs:schema>";
    if (XML_NS.equals(ns))
      return "<xs:schema xmlns:xs=\"http://www.w3.org/2001/XMLSchema\" targetNamespace=\""
          + XML_NS
          + "\"><xs:attribute name=\"base\" type=\"xs:anyURI\"/><xs:attribute name=\"lang\""
          + " type=\"xs:string\"/><xs:attribute name=\"space\"><xs:simpleType><xs:restriction"
          + " base=\"xs:NCName\"><xs:enumeration value=\"default\"/><xs:enumeration"
          + " value=\"preserve\"/></xs:restriction></xs:simpleType></xs:attribute><xs:attribute"
          + " name=\"id\" type=\"xs:ID\"/></xs:schema>";
    return null;
  }

  static class Input implements LSInput {
    String value;

    Input(String s) {
      value = s;
    }

    public Reader getCharacterStream() {
      return new StringReader(value);
    }

    public void setCharacterStream(Reader r) {}

    public InputStream getByteStream() {
      return null;
    }

    public void setByteStream(InputStream i) {}

    public String getStringData() {
      return value;
    }

    public void setStringData(String s) {
      value = s;
    }

    public String getSystemId() {
      return null;
    }

    public void setSystemId(String s) {}

    public String getPublicId() {
      return null;
    }

    public void setPublicId(String s) {}

    public String getBaseURI() {
      return null;
    }

    public void setBaseURI(String s) {}

    public String getEncoding() {
      return "UTF-8";
    }

    public void setEncoding(String s) {}

    public boolean getCertifiedText() {
      return false;
    }

    public void setCertifiedText(boolean b) {}
  }

  public static void main(String[] args) throws Exception {
    if (args.length < 2 || args.length > 3) {
      System.err.println(
          "Usage: java ValidateWorkbook.java workbook.twb official-schema.xsd [report.json]");
      System.exit(2);
    }
    Path workbook = Path.of(args[0]).toAbsolutePath().normalize(),
        schemaFile = Path.of(args[1]).toAbsolutePath().normalize(),
        dir = workbook.getParent();
    check(
        sha(Files.readAllBytes(schemaFile)).equals(SCHEMA_SHA256),
        "Official schema checksum changed");
    var factory = SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
    factory.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
    factory.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
    factory.setResourceResolver((type, namespaceURI, publicId, systemId, baseURI) -> {
      String s = extensionSchema(namespaceURI);
      return s == null ? null : new Input(s);
    });
    var validator = factory.newSchema(schemaFile.toFile()).newValidator();
    validator.setErrorHandler(
        new ErrorHandler() {
          public void warning(SAXParseException e) {}

          public void error(SAXParseException e) {
            errors.add("XSD line " + e.getLineNumber() + ": " + e.getMessage());
          }

          public void fatalError(SAXParseException e) {
            errors.add("XSD fatal line " + e.getLineNumber() + ": " + e.getMessage());
          }
        });
    validator.validate(new StreamSource(workbook.toFile()));
    checks++;
    Document doc = parse(workbook);
    List<Element> sources = select(doc, "/workbook/datasources/datasource");
    Map<String, Set<String>> fields = new HashMap<>();
    Set<String> parameters = new HashSet<>();
    Set<String> expectedPackage = new HashSet<>(Set.of(workbook.getFileName().toString()));
    for (Element s : sources) {
      String name = s.getAttribute("name");
      check(!fields.containsKey(name), "Duplicate datasource " + name);
      Set<String> columns = new HashSet<>();
      for (Element c : select(s, "column")) {
        check(
            columns.add(c.getAttribute("name")),
            "Duplicate field " + name + "/" + c.getAttribute("name"));
        if (name.equals("Parameters")) parameters.add(c.getAttribute("name"));
      }
      fields.put(name, columns);
      for (Element c : select(s, "connection[@class='textscan']")) {
        String relative = c.getAttribute("directory") + "/" + c.getAttribute("filename");
        Path file = dir.resolve(relative).normalize();
        check(
            !Path.of(relative).isAbsolute() && file.startsWith(dir),
            "Nonportable connection " + relative);
        check(Files.isRegularFile(file), "Missing embedded data " + relative);
        expectedPackage.add(relative);
        check(
            c.getAttribute("server").isEmpty() && c.getAttribute("password").isEmpty(),
            "External credential/host present");
        if (Files.isRegularFile(file)) {
          List<String> header = csvHeader(Files.readAllBytes(file));
          List<Element> mapped = select(c, "relation/columns/column");
          check(mapped.size() == header.size(), "CSV column count differs: " + relative);
          for (int i = 0; i < mapped.size() && i < header.size(); i++) {
            check(
                mapped.get(i).getAttribute("name").equals(header.get(i)),
                "CSV header mismatch " + relative + " column " + i);
            check(
                mapped.get(i).getAttribute("ordinal").equals(Integer.toString(i)),
                "Nonsequential CSV ordinal");
          }
        }
      }
    }
    // Resolve calculated-field references. Formula execution still requires Tableau.
    for (Element source : select(doc, "/workbook/datasources/datasource")) {
      String sourceName = source.getAttribute("name");
      for (Element calc : select(source, "column/calculation")) {
        Matcher match = Pattern.compile("\\[[^\\]]+\\]").matcher(calc.getAttribute("formula"));
        while (match.find()) {
          String token = match.group();
          if (token.equals("[Parameters]")) {
            check(
                match.find() && parameters.contains(match.group()),
                "Unresolved parameter in calculation");
          } else {
            check(
                fields.getOrDefault(sourceName, Set.of()).contains(token),
                "Unresolved calculated-field reference " + sourceName + "/" + token);
          }
        }
      }
    }
    Set<String> sheets = new HashSet<>();
    for (Element s : select(doc, "/workbook/worksheets/worksheet")) {
      String name = s.getAttribute("name");
      check(sheets.add(name), "Duplicate worksheet " + name);
      Map<String, Set<String>> instances = new HashMap<>();
      for (Element dep : select(s, "table/view/datasource-dependencies")) {
        String source = dep.getAttribute("datasource");
        check(fields.containsKey(source), "Unknown dependency datasource " + source);
        Set<String> declared = new HashSet<>();
        for (Element i : select(dep, "column-instance")) {
          check(declared.add(i.getAttribute("name")), "Duplicate column instance in " + name);
          check(
              fields.getOrDefault(source, Set.of()).contains(i.getAttribute("column")),
              "Unknown field in instance: " + name + "/" + i.getAttribute("column"));
        }
        instances.put(source, declared);
      }
      Pattern ref = Pattern.compile("\\[([^\\]]+)\\]\\.(\\[[^\\]]+\\])");
      List<String> refs = new ArrayList<>();
      for (Element e : select(s, "table/rows | table/cols")) refs.add(e.getTextContent());
      for (Element e :
          select(
              s, "table/panes/pane/encodings/* | table/view/filter | table/view/computed-sort")) {
        refs.add(e.getAttribute("column"));
        if (e.hasAttribute("using")) refs.add(e.getAttribute("using"));
      }
      for (String value : refs) {
        Matcher m = ref.matcher(value);
        while (m.find())
          check(
              instances.getOrDefault(m.group(1), Set.of()).contains(m.group(2)),
              "Unresolved sheet field " + name + "/" + m.group());
      }
    }
    Set<String> dashboardNames = new HashSet<>(), zoneIds = new HashSet<>();
    for (Element d : select(doc, "/workbook/dashboards/dashboard")) {
      String name = d.getAttribute("name");
      check(dashboardNames.add(name), "Duplicate dashboard " + name);
      Element size = select(d, "size").get(0);
      int w = Integer.parseInt(size.getAttribute("maxwidth")),
          h = Integer.parseInt(size.getAttribute("maxheight"));
      check(
          size.getAttribute("maxwidth").equals(size.getAttribute("minwidth"))
              && size.getAttribute("maxheight").equals(size.getAttribute("minheight")),
          "Fixed dashboard dimensions disagree");
      check(!select(d, "datasources").isEmpty(), "Dashboard datasource block missing");
      for (Element z : select(d, "zones//zone")) {
        check(zoneIds.add(z.getAttribute("id")), "Duplicate zone ID " + z.getAttribute("id"));
        int x = Integer.parseInt(z.getAttribute("x")),
            y = Integer.parseInt(z.getAttribute("y")),
            zw = Integer.parseInt(z.getAttribute("w")),
            zh = Integer.parseInt(z.getAttribute("h"));
        check(
            x >= 0 && y >= 0 && zw > 0 && zh > 0 && x + zw <= w && y + zh <= h,
            "Dashboard zone outside canvas " + name + "/" + z.getAttribute("id"));
        if (z.getAttribute("type-v2").equals("visual"))
          check(
              sheets.contains(z.getAttribute("name")),
              "Missing dashboard worksheet " + z.getAttribute("name"));
        if (z.getAttribute("type-v2").equals("paramctrl"))
          check(
              parameters.contains(z.getAttribute("param").replace("[Parameters].", "")),
              "Unknown parameter control");
      }
    }
    for (Element win : select(doc, "/workbook/windows/window")) {
      check(
          (win.getAttribute("class").equals("dashboard") ? dashboardNames : sheets)
              .contains(win.getAttribute("name")),
          "Unknown window target");
      for (Element p : select(win, "viewpoints/viewpoint"))
        check(sheets.contains(p.getAttribute("name")), "Unknown viewpoint");
    }
    Path packaged =
        workbook.resolveSibling(workbook.getFileName().toString().replaceFirst("\\.twb$", ".twbx"));
    Set<String> found = new HashSet<>();
    check(Files.isRegularFile(packaged), "Packaged workbook missing");
    if (Files.isRegularFile(packaged))
      try (var in = new ZipInputStream(Files.newInputStream(packaged))) {
        ZipEntry entry;
        while ((entry = in.getNextEntry()) != null) {
          String name = entry.getName();
          check(found.add(name), "Duplicate ZIP entry " + name);
          check(expectedPackage.contains(name), "Unexpected ZIP entry " + name);
          byte[] data = in.readAllBytes();
          Path original = dir.resolve(name).normalize();
          check(original.startsWith(dir), "Unsafe ZIP path");
          if (Files.isRegularFile(original))
            check(
                Arrays.equals(data, Files.readAllBytes(original)),
                "Packaged bytes differ from source: " + name);
          in.closeEntry();
        }
      }
    check(found.equals(expectedPackage), "TWBX contents do not match workbook connections");
    String report =
        "{\n  \"status\": "
            + quote(errors.isEmpty() ? "PASS" : "FAIL")
            + ",\n  \"checks\": "
            + checks
            + ",\n  \"dashboard_count\": "
            + dashboardNames.size()
            + ",\n  \"worksheet_count\": "
            + sheets.size()
            + ",\n  \"schema_sha256\": "
            + quote(sha(Files.readAllBytes(schemaFile)))
            + ",\n  \"workbook_sha256\": "
            + quote(sha(Files.readAllBytes(workbook)))
            + ",\n"
            + "  \"tableau_rendering\": \"NOT_RUN\",\n"
            + "  \"limitations\": [\"XSD and package checks do not guarantee loading,"
            + " calculated-field evaluation or visual behaviour in Tableau.\",\"Tableau"
            + " Desktop/Public acceptance testing and publication remain separate release"
            + " gates.\"],\n"
            + "  \"errors\": "
            + arr(errors)
            + "\n}\n";
    if (args.length == 3) {
      Path reportPath = Path.of(args[2]);
      if (reportPath.getParent() != null) Files.createDirectories(reportPath.getParent());
      Files.writeString(reportPath, report);
    }
    System.out.print(report);
    if (!errors.isEmpty()) System.exit(1);
  }
}
