# Regression checks

| Risk | Check |
| --- | --- |
| Parallel workers reject the PL/pgSQL timestamp parser | The parser runs with `PARALLEL UNSAFE`. Full-source execution covers all 1,595,923 events. |
| Unknown timestamps create false ties | Invalid timestamps yield a null tie count. |
| A different database search path breaks scenarios | The scenario function retains the project search path. |
| A failed rerun leaves stale outputs | Tests check rollback and failure reporting. Only a complete manifest identifies a usable export. |
| Replacing the schema removes unrelated objects | The runner refuses replacement when external dependencies exist. |
| Test data overwrites published extracts | The fixture runner rejects historical destinations and symlink aliases. |
| CSV header quoting hides a Tableau defect | The negative test handles PostgreSQL's unquoted headers. |

[PostgreSQL tests](../evidence/sql/integration-tests.json) · [Tableau negative tests](../evidence/tableau-negative-validation.json) · [All validation records](RELEASE_VALIDATION.md)
