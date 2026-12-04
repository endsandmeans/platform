> [Addendum 2](002-product-definition-trust-and-exposure.md) supersedes the local source-review gates and founder decision timing below.

# ENDS & MEANS
## Addendum 1: Foundations, source terms and development triggers

**Applies to:** endsandmeans/platform, current working branch
**Status:** Permanent. Commit this file unchanged as `docs/addenda/001-foundations-and-source-terms.md`.
**Relationship to earlier instructions:** This adds to `docs/spec.md` and to the UI governance instructions already given. Where they conflict, this addendum wins and you update the spec to match.

---

# READ FIRST: HOW TO WORK WITH THIS ADDENDUM

This section is your working instruction. Everything you need to decide how to proceed is here. Do not ask the founder which path to take.

## This is a large change. Work in resumable steps.

Section 5 reshapes the schema, the importer and several interface paths. It may not fit in one session.

- Work through Section 5 in the order given. The order reflects dependencies.
- Finish one item completely, including its revisions to completed work and its tests, before starting the next.
- Commit after each item. The repository must build and its tests must pass at every commit.
- After each item, update its status in `docs/implementation-plan.md`.
- If the session ends before Section 5 is complete, the plan must show exactly which items are done, which one is in progress and what remains, so the next session resumes from the plan alone.
- When you start a session and find this addendum partly implemented, read the plan and continue from the first unfinished item. Do not restart.

## Combine this with the UI governance work.

You were given UI governance instructions earlier: remove the RecordProfile exemption, move enforcement to standard lint rules, use maintained components, move SQL into named query modules, add a copy registry, add citation primitives, record the graph decision, automate accessibility checks and update the governance documentation.

- Check the branch to see which of those tasks are complete.
- Treat every unfinished one as part of this addendum and complete it in this work.
- Where the two sets of instructions cover the same thing, build it once:
  - The copy registry also holds the claim statement templates (5.8).
  - The citation primitives display the sourced attributes (5.2), the data version stamp (5.11) and the metric references (5.12).
  - The named query modules read only through the versioned data contract (5.13).
  - The formatting module (5.14) is enforced by the same checks as the rest of the interface.
- Do the schema items the interface depends on (5.1 to 5.7) before the interface items that display them.
- List in your report which UI governance tasks were already complete and which you completed here.

## Ingestion of real records will stop until the founder approves the terms records. Plan around it.

Item 5.1 blocks any connector whose terms record is below founder review. You cannot grant that review.

- Prepare complete terms records for the FEC and IRS sources and mark them "awaiting founder review".
- Put both records in your report in a form the founder can read and approve quickly: the terms URL, your summary of what the terms allow and restrict, each field you filled in and anything you were unsure about.
- Provide one documented command the founder runs to approve a terms record. It must record the founder's name and the date. Do not run it yourself.
- Keep the real records already imported. Backfill them under the new model, and withhold them from public surfaces until their source's terms record is approved.
- Continue all development and testing on synthetic data. The synthetic dataset has its own terms record, approved for demonstration use, so demonstration mode keeps working throughout.
- Tests that need an approved real-source record use a test-only fixture. They never change the status of a real terms record.
- Do not treat the blocked connectors as a blocker for the rest of this addendum.

## One item here was not discussed with the founder before.

Item 5.16, a dependency license and vulnerability check in continuous integration, is new. Build it with the rest, and name it in your report as an addition.

---

# 1. WHAT TO DO WITH THIS ADDENDUM

Do these in order, following the working instructions above.

1. Commit this file at the path above.
2. Audit all completed work against it (Section 2).
3. Update the plan, roadmap, spec and AGENTS.md (Section 3).
4. Build every item in Section 5, including revisions to completed work.
5. Draft the founder decision documents in Section 6. Do not make those decisions.
6. Record every item in Section 7 with its trigger. Do not build them yet.
7. Report (Section 9).

Work on the existing branch. Do not push to `main`. Do not deploy.

Each item below has a **trigger**: the condition that makes building it appropriate. Section 5 items have triggers that are already met. Section 7 items have triggers that are not met yet.

---

# 2. AUDIT AND REVISE COMPLETED WORK

Some of this addendum would have shaped work that is already finished. Bring that work into line now.

1. Review every migration, the importer, the manifests, the fixtures, the tests, the web application and the documentation against Sections 4 and 5.
2. Produce an audit table: file or component, the addendum item it conflicts with, and the revision made.
3. Revise the completed work. Do not leave old and new approaches side by side.
4. Change the schema through new forward migrations. Do not edit a migration that has already been applied, since the migration ledger checks file checksums.
5. Backfill existing rows, including the imported sample records and the synthetic fixtures, so no record predates the new rules.
6. Update or add tests for every revision.
7. If revising a piece of completed work is not possible in this session, say so in the report with the reason. Do not mark it done.

Known conflicts to check first. This list is a starting point, not the full audit.

- `core.source_record.license` holds free text, and the importer sets `redistributable` to true for every record.
- `core.assertion.reviewed` is a boolean the importer sets itself.
- `core.entity.name` is updated in place and has no source or history.
- `core.geography.place` is free text.
- `core.transfer.booked_on` is a required full date.
- Assertion statements are composed as free text in the importer.
- The importer builds one SQL string per run and pipes it to `psql`.
- The migration runner in `scripts/db.py` is custom code.

---

# 3. UPDATE THE PLAN, ROADMAP AND STANDING INSTRUCTIONS

1. **`docs/implementation-plan.md`:** add every Section 5 item as sequenced work, with the audit revisions from Section 2. Mark each as done, in progress or blocked when you finish.
2. **`ROADMAP.md`:** add two sections.
   - "Deferred items and triggers": a table of every Section 7 item with its trigger and its first step.
   - "Pre-launch gate": the conditions in Section 8.
3. **`docs/spec.md`:** revise the affected sections so the spec does not contradict this addendum. Add a line at the top of the spec pointing to `docs/addenda/`.
4. **`AGENTS.md`:** add these standing rules, briefly.
   - At the start of every session, read the trigger table in `ROADMAP.md` and report any trigger that has fired or is about to.
   - Do not build a deferred item before its trigger. Do not skip one after its trigger.
   - No source is ingested without an approved terms record.
   - Keep AGENTS.md under 32 KiB.
5. **Architecture decision records:** write one for each decision this addendum asks you to make.
6. Keep the roadmap honest. Do not list an item as complete when only its first step exists.

---

# 4. SOURCE TERMS POLICY

## Policy statement

Add this to `docs/data-sources.md` and reference it from AGENTS.md.

> Ends & Means collects, stores, displays and redistributes third-party data only as each source's license, terms of use, API terms and applicable law allow. Every source has a recorded terms review before any of its records are ingested. Each record carries its source's attribution, display, redistribution, personal-data and commercial-use conditions, and the platform enforces them in display, search, export and API. Where terms are unclear, conflicting or changed, the affected data is withheld from publication until reviewed. Public accessibility of information is not treated as permission to reuse it.

## Review levels

Every terms record states which level of review it has had. Never present a lower level as a higher one.

- **Unreviewed:** no review. Ingestion is blocked.
- **Automated summary:** a tool or model summarized the terms. Ingestion is blocked.
- **Founder review:** the founder read the terms and approved the record. Ingestion for local development is allowed.
- **Legal review:** a qualified lawyer reviewed the record. Required by the pre-launch gate in Section 8.

You may prepare a terms record and summarize the terms. You may not mark a record as founder reviewed or legally reviewed. Leave that field for the founder.

---

# 5. BUILD NOW

Each trigger below is already met by work in progress.

## 5.1 Structured source terms and enforcement

**Trigger:** met. Two sources are already ingested.

- Replace the free-text license field with a terms record per source, kept in the connector manifest and mirrored in the database.
- Fields: terms URL, date reviewed, checksum and saved copy of the reviewed terms, license name, required attribution wording, whether display is allowed, whether redistribution and export are allowed, rate limits, personal-data restrictions, commercial-use restrictions, review level, reviewer, review date, notes on open questions.
- A connector refuses to run unless its terms record exists and is at founder review or above.
- Display, search, export and API read these fields and exclude restricted records at the query level.
- Remove the hardcoded `redistributable = true`. The value comes from the terms record.
- Add a command that re-fetches each terms page, compares its checksum to the saved copy and flags the source for re-review when it differs. Flagged sources stop ingesting until re-reviewed.
- Show required attribution wherever a source's data is displayed or exported.
- Backfill terms records for the FEC and IRS sources. Mark them as awaiting founder review, and do not approve them yourself.
- Add a terms record for the synthetic dataset, approved for demonstration use only.
- Add the founder approval command described in the working instructions.
- Tests: ingestion is blocked without an approved record; a restricted record is absent from exports; changed terms flag the source.

## 5.2 Sourced entity attributes

**Trigger:** met. Entities already have names and types with no claim behind them.

- Extend the assertion model so an entity attribute (name, type, description, stated mission, registration detail, address, leadership role) is a claim with a source, a locator, a classification and a revision history, the same as a relationship.
- Stop updating entity names in place. A new name is a new revision. Earlier names remain visible as historical names.
- Backfill attribute claims for every existing entity.
- The published view of an entity is derived from its current attribute claims.
- This is what makes a citation beside every displayed value possible.

## 5.3 Geography as reference data

**Trigger:** met. Geographic filters already run on free-text place names.

- Add a geography table with a stable internal identifier, standard codes (ISO 3166 for countries and subdivisions, national codes such as US Census GEOID below that), a type, a parent, and validity dates for boundaries that change.
- Geographic associations reference that table. Remove free-text places.
- Load reference geography from open, redistributable sources and give it a terms record like any other source.
- Do not assume the United States anywhere in the schema.
- Migrate existing geography rows.

## 5.4 Date precision and reporting periods

**Trigger:** met. Imported filings report periods, and the schema requires full dates.

- Add a precision field to every date that comes from a source: day, month, quarter, year or unknown.
- Add reporting period, fiscal year and calendar year where a source reports them.
- Allow a transfer with a period and no exact date.
- Display dates at their true precision. Do not show a fabricated day or month.
- Date filters must handle period-only records in a documented, tested way.

## 5.5 Review as a record

**Trigger:** met. The importer marks its own records as reviewed.

- Replace the boolean with a review record: what was reviewed, the reviewer (a named person, or a named and versioned automated rule), the decision, the basis and the time.
- An automated rule that publishes records is a reviewer. Give it a name, a version and documentation.
- A claim's publication status is derived from its review records.
- Review records are append-only.
- Backfill a review record for every existing published claim.

## 5.6 Suppression without deletion

**Trigger:** met. History is immutable and there is no way to withdraw a record.

- Add a suppression record that hides a claim, attribute, entity or source from every public surface without deleting it.
- Fields: target, reason category (correction, privacy, legal, terms change, error), explanation, who decided, when, and whether a public notice is shown in its place.
- Suppression is reversible, and reversal is also a record.
- Public views exclude suppressed records at the query level.
- Tests: a suppressed record disappears from pages, search, graph traversal, totals and exports, and its history is intact.

## 5.7 Entity resolution records

**Trigger:** met. Two sources already identify organizations by different identifiers.

- Add tables for match candidates and match decisions: the entities involved, the evidence, the method and its version, the decision, who decided and when.
- Add merge and split records. A merge is reversible.
- Add redirects so a merged entity's URL keeps working and points to the surviving entity.
- Matching stays exact-identifier only for now. Similar names never trigger a merge.
- Tests: a merge can be reversed; a merged URL redirects; a name-only similarity creates no merge.

## 5.8 Templated claim statements

**Trigger:** met. The importer writes claim wording as free text.

- Generate every claim statement from one template per relationship type or attribute type, filled from structured fields.
- Keep the templates in the copy registry so wording has one owner and is reviewable.
- Templates must be neutral and must not imply coordination, control, intent or wrongdoing.
- Stored claims keep their structured fields. The statement is rendered, not hand-written.
- Regenerate statements for existing claims.

## 5.9 Bulk loading and a volume test

**Trigger:** met. The next import step moves from tens of records to full files.

- Replace the single generated SQL string with staging tables loaded by `COPY`, then set-based inserts into the core tables.
- Keep imports idempotent and keep the sampling rule recorded.
- Add a volume test using generated synthetic data at realistic scale: at least one million relationships and the matching entities, sources and transfers.
- Set and document performance budgets for the homepage, an entity profile, search and a depth-two graph traversal. Run them against the volume data.
- Report the measured results. If a budget fails, fix the query or index first. Propose larger changes in the report instead of making them.

## 5.10 Standard tooling in place of custom code

**Trigger:** met. More work is about to be built on the custom migration runner and importer plumbing.

- Evaluate replacing the custom migration runner with a maintained, plain-SQL migration tool.
- Evaluate replacing string-built SQL piped to `psql` with a maintained PostgreSQL driver using parameterized statements and `COPY`.
- Switch unless there is a specific reason not to. Record the decision and the reason either way.
- Preserve the existing migration ledger's history when switching.

## 5.11 Data version stamp

**Trigger:** met. Pages already show figures that will change with each import.

- Give each published state of the data an identifier derived from the import runs and methodology version it reflects.
- Show it in the footer, on the coverage page and in every export.
- Citation displays include it, so a figure can be traced to the data state it came from.

## 5.12 Metric registry

**Trigger:** met. The homepage already orders campaigns and shows totals.

- Register every ranking criterion, count and financial total: name, plain-language definition, formula or query, inclusion criteria, methodology version and known limitations.
- The interface shows the metric name beside any ordered list or computed figure and links to its definition.
- Computed figures cite their metric and its version.
- No ordering or total may exist outside the registry. Enforce this in the checks.

## 5.13 Versioned public data contract

**Trigger:** met. The `api` schema is already the only surface the web application reads.

- Declare the current `api` schema as version 1 and document it as a contract.
- Changes that break it require a new version alongside the old one.
- The web application reads only through this contract.

## 5.14 Formatting in one place

**Trigger:** met. Dates and amounts are already formatted in several components.

- Route every date, number and currency display through one locale-aware formatting module.
- Amounts display in their original currency with the currency shown.
- No component formats these values itself. Enforce this in the checks.

## 5.15 Publication rules for people

**Trigger:** met. `person` is already an entity type.

- A person entity is not publishable by default.
- Publishing a person requires a recorded public or institutional capacity backed by a source, such as an officer or director role in a filing.
- Never store or publish residential addresses, private contact details or personal identifiers.
- Person records are excluded from bulk exports until the founder approves a policy that allows it.
- Tests: a person with no documented public capacity never appears on any public surface.

## 5.16 Dependency license check

**Trigger:** met. The dependency list is growing.

- Add a continuous integration check that fails on any dependency whose license is incompatible with AGPL-3.0 or unknown.
- Add automated dependency vulnerability alerts.

---

# 6. FOUNDER DECISIONS: DRAFT, DO NOT DECIDE

**Trigger for each:** met. These are cheap now and constrain later choices.

For each one, write a short options document under `docs/decisions/` marked "awaiting founder decision". Lay out the options, the consequences and a recommendation. Do not adopt one.

1. **Contributor terms.** Developer Certificate of Origin sign-off, a contributor license agreement, or neither. This determines whether licensing can ever change. Until decided, do not merge outside contributions.
2. **Rules for people.** A written policy for when a person is publishable, what is never shown and how a person requests correction or removal. Draft it in `docs/privacy.md`.
3. **Name clearance.** The founder will check trademarks and domains for "Ends & Means". Your only task is to confirm that all naming and branding still comes from the central configuration, so a rename stays a small change.

---

# 7. DEFERRED ITEMS AND THEIR TRIGGERS

Do not build these now. Enter each in the roadmap's trigger table with its trigger and first step.

| Item | Trigger | First step when triggered |
| --- | --- | --- |
| Raw source archive outside the database | Before the first import beyond bounded samples, or before the first scheduled sync | Content-addressed file storage with checksums, behind a storage interface |
| Scheduled synchronization | When any source needs a second import | Job runner, incremental update and amended-filing handling for that source |
| Full transaction ingestion | After 5.1, 5.4, 5.5 and 5.9 are complete and the source's terms record is founder reviewed | Committee-to-committee transactions for one cycle |
| Individual contributor records | After the people policy is approved and has had legal review | Source-specific publication policy |
| Additional data sources | One at a time, after a terms record reaches founder review | Connector manifest and terms record |
| Entity matching beyond exact identifiers | When two sources share entities with no common identifier | Candidate generation with manual review, using the 5.7 tables |
| Currency conversion and inflation adjustment | Before any total combines currencies or compares across years | Conversion metadata and a documented method in the metric registry |
| Automated network discovery | After full transaction data is loaded and the metric registry exists | One documented, versioned, tested algorithm |
| Materialized views, partitioning, a search service or a graph database | Only when a measured budget from 5.9 fails after query and index fixes | A decision record with the measurements |
| Multilingual names, transliteration and search | Before the first non-English source | Language-tagged names and per-language search configuration |
| Non-US privacy law | Before any non-US source, or before publishing people resident outside the US | Legal review of the jurisdiction |
| Public corrections and right-of-reply process | Before any public deployment with real data | Public request form and workflow on the 5.5 and 5.6 records |
| Takedown and legal-threat handling | Before any public deployment with real data | Written procedure and a contact address |
| Rate limiting, abuse and scraping controls | Before any public deployment | Request limits at the edge and per-route |
| Backup and restore drills | Before any deployment holding data that cannot be rebuilt from sources | Scheduled backups and a tested restore |
| Monitoring and privacy-respecting analytics | Before any public deployment | Structured logs and error reporting without search histories |
| Security review and threat model | Before any public deployment | Written threat model and dependency audit |
| Human accessibility review | Before any public deployment | Screen-reader and keyboard walkthrough of every route |
| Public API and bulk exports | After terms enforcement is tested and the pre-launch gate is passed | Read-only endpoints on the versioned contract |
| Community submissions | After the review, suppression and corrections workflows exist and have had legal review | Submission queue that never publishes automatically |
| Legal entity or fiscal sponsorship | Before accepting any money | Founder decision with legal advice |
| Donations or other funding mechanisms | After a legal entity or sponsor exists | Founder decision |
| Platform self-profile | When the platform has funding, an entity or institutional relationships to disclose | Entity profile using the standard evidence model |

If your work would cross a trigger, stop before crossing it, report it and wait for founder approval.

---

# 8. PRE-LAUNCH GATE

No public deployment with real data until all of these are true. Add this list to the roadmap.

- Every ingested source has a terms record at legal review.
- A lawyer has reviewed the privacy policy, the corrections process, the site terms and the claim statement templates.
- A lawyer has reviewed how inferred and disputed relationships are worded and displayed.
- The people policy is approved and enforced.
- The corrections, takedown and abuse procedures exist and have a working contact.
- Rate limiting, backups with a tested restore, monitoring, the security review and the human accessibility review are complete.
- The founder has approved the deployment in writing.

Legal review is also required at these earlier or separate points:

- Before publishing any individual's name from contributor data.
- Before ingesting any source whose terms are ambiguous or restrict redistribution or commercial use.
- Before accepting any money.
- Before offering bulk exports or a public API.
- Before ingesting non-US data or accepting user submissions.

You cannot satisfy a legal review. Flag each point when it is reached and stop.

---

# 9. REPORT

End with a report containing:

1. The audit table from Section 2.
2. For each Section 5 item: what was built, what completed work was revised, and the tests added.
3. The decision documents drafted under Section 6.
4. Confirmation that the plan, roadmap, spec and AGENTS.md were updated, with the sections changed.
5. The measured results of the volume test against each budget.
6. The exact commands run and their results.
7. Anything not completed, with the reason.
8. Any trigger that has fired or is close.
9. The FEC and IRS terms records, laid out for founder approval, with the approval command.
10. Which UI governance tasks were already complete and which you completed in this work.

Do not report a check as passing unless you ran it. Do not report an item as complete when only part of it exists.
