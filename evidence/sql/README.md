# PostgreSQL verification

| Record | Scope |
| --- | --- |
| [Historical run](execution.json) | PostgreSQL version, population counts and file hashes |
| [Fixture run](fixture-execution.json) | Synthetic boundary cases in a separate schema |
| [Integration tests](integration-tests.json) | Fixture results, SQL constraints, rollback and replacement safeguards |
| [Migration comparison](migration-comparison.json) | Detailed exports matched by key against the earlier baseline |

[Reproduce the analysis](../../sql/README.md) · [Regression checks](../../docs/REVIEW.md)
