# PostgreSQL driver and migration history

Adopt Psycopg 3 for the trusted writer. Retain the existing plain-SQL migration ledger and move its execution to the same driver. Setup installs the pinned driver and binary distribution in a checkout-local Python environment. The web application continues to receive only its reader login.

The register and transfer connectors stream rows into PostgreSQL's native COPY protocol inside the release transaction. The driver adapts JSON and bound parameters. Release detection, source-policy checks and flag updates use parameters. No connector serializes a release to a SQL script or a temporary file. Committed fixture SQL, the interactive PostgreSQL shell and low-level database test probes still use psql. [Psycopg COPY documentation](https://www.psycopg.org/psycopg3/docs/basic/copy.html)

Two maintained migration tools were evaluated on December 4, 2026.

| Tool | Evidence | Fit with the applied ledger |
| --- | --- | --- |
| Yoyo 9.0.0 | An isolated SQLite trial applied a plain SQL migration, changed its SQL under the same name and asked Yoyo which migrations remained. Its migration hash stayed equal and it reported zero pending migrations. | Native migration identity does not provide this repository's byte-for-byte edit detection. Switching would retain a second integrity mechanism and migrate the ledger. [Yoyo documentation](https://ollycope.com/software/yoyo/latest/) |
| dbmate | Its SQL format uses migration direction markers and tracks the applied numeric version. [Project documentation](https://github.com/amacneil/dbmate#creating-migrations) | Adopting the format for the 49 applied files would change their checksums or require a compatibility layer. A version-only history cannot attest to their original bytes. |

The ledger retains the original names, SHA-256 values and application timestamps. An advisory lock serializes competing migration batches. All staged schema changes, new ledger entries and claim-template installation commit together. A missing applied file, a changed digest, a failed migration or a failed template installation aborts the transaction. A successor SQL file carries each schema change. No shadow version table is required.
