# Computation boundary

Status is provisional under Addendum 2 §4.4. Decide before a method outside the allowed list is needed, including first use of OCR.

The [computation registry](../../governance/computation.json) allows rule-based parsing, exact and normalized string matching, SQL, deterministic graph algorithms and deterministic classical statistics. Each method has a version, owner and reproducible rule. No model decides a fact, match, classification or summary during ingestion or in the application. AI assistance in development, tests and documentation is allowed. OCR remains deferred until a needed source exists only in scans.

A narrower alternative is exact identifiers and direct SQL only. A possible future change is reviewed OCR using a fixed engine version, machine-extracted labels and explicit human review. Changing the product boundary requires a decision at that trigger and corresponding registry, methodology and CI changes. Adding a reviewed implementation within an existing allowed method requires its version, owner and regression cases.
