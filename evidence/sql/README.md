# PostgreSQL execution evidence

- [execution.json](execution.json): native historical PostgreSQL execution,
  source/implementation/output hashes and exact population counts.
- [fixture-execution.json](fixture-execution.json): the synthetic fixture run;
  these records never form part of the historical dashboard.
- [integration-tests.json](integration-tests.json): independent fixture checks,
  SQL boundary contracts and intentional failure/rollback tests.
- [migration-comparison.json](migration-comparison.json): every field in the
  detailed exports compared with the validated pre-migration baseline.

An execution pass establishes the recorded host's result only. Native Excel,
Tableau and remote CI checks are separate acceptance steps. Numerical equality
does not establish a causal explanation or an attainable operational saving.
