# ENDS & MEANS
## Addendum 4: The explorer and disclosure timing

**Applies to:** endsandmeans/platform
**Status:** Permanent. Commit this file unchanged as `docs/addenda/004-explorer-and-disclosure.md`.
**Relationship to earlier instructions:** This adds to `docs/spec.json` (rendered as `docs/spec.md`) and Addenda 1 to 3. Where they conflict, this addendum wins and you update the earlier documents to match. Section 1.6 amends Addendum 3 §1.4.

---

# READ FIRST: HOW TO WORK WITH THIS ADDENDUM

This section is your working instruction. Do not ask the founder which path to take.

## What this addendum is for

The network page is the product's explorer. It should not be a dashboard a reader has to learn. A person with little time should be able to look up an organization and see at a glance that something is worth a closer look, without the site saying what it means. The site does this by showing the same standardized facts for every organization and every pair of organizations that exchange money, and by placing each figure among all comparable organizations. Whether a pattern is good or bad is the reader's decision.

Two views carry equal weight. The view before an outcome (a vote, a grant decision) shows what is on file in time to act on it. The view after the outcome gives regulators, journalists, parties and researchers records solid enough to act on. Every feature below serves both, and the link between them is part of the record.

## Order of work

1. Commit this file unchanged at the path above. Add a line at the top of `docs/addenda/003-public-layer.md` pointing here for the amended §1.4.
2. Start from the branch `design/civic-ledger-redesign` at or after commit `3611832`. Read `git diff 4fb41ed..HEAD` and any uncommitted changes first. The design rules in `docs/ui-governance.md` apply to everything below.
3. Record the founder decisions in Section 1.
4. Set up specification maintenance (Section 2) before building features. Every later commit depends on it.
5. Audit and revise completed work (Section 3).
6. Build Section 4 in order, 4.1 to 4.9. Each item builds on the one before.
7. Apply Section 5 throughout.
8. Update the plan, roadmap, spec, methodology, privacy notes, AGENTS.md and founder actions (Section 6).
9. Report (Section 8).

## Work in resumable steps

- Finish one item completely, with its revisions to completed work, its spec update and its tests, before starting the next.
- Commit after each item. The repository must build and pass its tests at every commit, including `make test-spec`.
- Update each item's status in `docs/implementation-plan.md` as you go.
- If you find this addendum partly implemented, continue from the first unfinished item. Do not restart.

## Pull requests

- Work on `design/civic-ledger-redesign`, or a branch from it, in a pull request.
- Do not push to `main`. Do not merge. Do not deploy. Merging is the founder's action.

## Rules that carry over

Everything in the earlier addenda's working instructions still applies: founder decisions wait for their triggers, provisional defaults, the founder actions file, flag ahead, the research rules, "the repository is public" and the public-layer wording rules. Build everything on synthetic fixtures. Real data reaches the site only through the existing terms and import gates. New source record types need terms records before any real retrieval.

---

# 1. FOUNDER DECISIONS RECORDED

These are decided, not provisional. Write each as a decision record under `docs/decisions/`.

## 1.1 Before and after the outcome carry equal weight

The view before an outcome is a forecast from what is on file. The view after it is evidence for institutions that act on records. Neither is secondary. Every organization page shows what was on file at a chosen day and what is on file now, and records the date each fact entered the record.

## 1.2 Standardized facts, compared in pairs

Organizations are compared through a consistent set of documented attributes. The attributes may differ by organization type, but a comparison always pairs like with like. The site never classifies relatedness, never derives focus from names or free text, and never states what a pattern means.

## 1.3 No composite score

Do not combine attributes into a score, a count of extreme values or any ranking of how unusual an organization looks. Readers may sort by any single registered attribute. The choice of what to sort by is theirs.

## 1.4 Amount is shown by line thickness, not color

Funding lines are not colored by amount. Line thickness encodes the documented amount in three registered steps, computed separately for each currency. Undisclosed amounts draw as hollow dashed lines. The printed amount stays on every line. Color stays reserved for meaning: money, the traced path and the focus entity.

## 1.5 Individuals appear as counts, never as names

The site does not store or display the names of individual contributors or other private individuals found in filings, such as treasurers or payees who are individuals. Individuals are grouped by a keyed one-way code (Section 4.6) and shown as counts and amounts, each linked to the source filing where a reader can see the original record. People acting in documented institutional capacities remain under the existing people policy. This narrows the earlier policy. It does not by itself approve importing real individual contributor records; that import keeps its existing gate in the spec's ingestion scope.

## 1.6 Watch feeds replace election-timed alert restrictions for user choices

This amends Addendum 3 §1.4. The site may offer watch feeds that a reader subscribes to for the organizations, races, scopes or saved filters they choose. A feed item may state the time remaining until a scheduled date taken from an official calendar, including an election. Triggers are symmetric: any new filing or record in the chosen scope, for every organization and candidate alike. The site adds no emphasis, ranking or wording of its own choosing based on closeness to an election, and the rest of Addendum 3 §1.4 stands. Feeds ship without email. An email option is deferred (Section 7).

## 1.7 Real cases are private acceptance tests, never features

Real cases that motivated this addendum, including committees reported in 2026 as funded through intermediaries with generic names, serve only as private acceptance checks against bounded local samples under existing terms. They never appear in fixtures, documentation examples, featured views or tests in the repository. Public fixtures are synthetic replicas of the same structures. Every structure is replicated for organizations from different sides and causes, so the same features expose the same mechanics regardless of who is involved.

## 1.8 The specification is maintained as data

`docs/spec.json` is the specification. `docs/spec.md` is generated from it and committed alongside it. Every change to the site updates the JSON, at minimum with a `revisions` entry naming the affected nodes. Notes of the form "Supplement §N" attach to a specific block and line of the spec and point to a private companion document kept outside version control. Public files never describe what a note concerns.

---

# 2. SPECIFICATION MAINTENANCE

The founder has already converted the specification and added the tooling. Verify it and keep it working.

- `docs/spec.json` holds ordered nodes (`id`, `level`, `number`, `title`, `blocks`). A block is `{ "text": ..., "notes": [{ "ref": "N", "line": L }] }`. Note `line` is optional and defaults to the last line of the block.
- `node scripts/spec.mjs render` writes `docs/spec.md`. Never edit the Markdown directly.
- `node scripts/spec.mjs check` fails if the Markdown is stale, a node id repeats or a note is malformed. When the private companion is present locally, it also fails if a note has no companion entry or a companion entry points to a missing node.
- `node scripts/spec.mjs changed origin/main` fails if files under `apps/`, `ingestion/`, `migrations/`, `scripts/`, `governance/` or `tests/`, the `Makefile` or `package.json` changed without a change to `docs/spec.json`.
- `make test-spec` runs both and is part of `make test`.

When this addendum adds spec text for watch feeds, contributor counts, shared infrastructure, disclosure timing statements, new mechanism labels and scheduled filing updates, attach notes §12, §13, §14, §15, §16 and §17 respectively to the block that states each rule. Then add the new node ids to the `locations` of the matching entry in the private companion if you can read it, and render the companion with `node scripts/spec.mjs supplement`. If you cannot read it, list the node ids in your report for the founder.

Tests: a stale Markdown file fails; a malformed note fails; a site change without a spec change fails; a pure documentation change passes.

---

# 3. AUDIT AND REVISE COMPLETED WORK

Follow the procedure in Addendum 2 §2: review, produce an audit table (component, conflicting item, revision made), revise without leaving old and new approaches side by side, change the schema only through forward migrations with backfill, and add tests for every revision.

Check these first:

- **Network page order.** The traced path panel currently sits above the diagram, and the inspector, branch navigation and path-trace forms are separate cards below it. Section 4.1 moves the diagram directly under the search, sort and filter controls and consolidates the cards into one panel.
- **Graph encoding.** Funding lines are colored as one category, and any amount-based coloring must be removed (decision 1.4). Edge labels already show amounts. Keep them.
- **Privacy notes.** `docs/privacy.md` excludes treasurer names, addresses and individual contributor records from transfer imports. Section 4.6 retains keyed codes for these, never plaintext. Update the notes, the import allowlists and their tests together.
- **Synthetic fixtures.** They lack registration dates, treasurers, addresses, payees, independent expenditures with support or oppose indicators, reporting deadlines, filing receipt times, committees that fund committees, and committees whose donors are disclosed after an election. Add them (Section 4.9).
- **Election rule.** Remove the countdown and alert prohibition from any code, tests or docs that enforce Addendum 3 §1.4 for user-chosen watch feeds only. Keep the ban on site-chosen emphasis.
- **Volume test.** Every new route, including each feed route, gets a budget in the million-transfer test.

---

# 4. THE EXPLORER AND DISCLOSURE TIMING

## 4.1 Explorer layout

**Problem:** The diagram is the clearest summary of a network, but it sits below several cards. Detail is spread across separate panels.

**Build:**

- Directly under the search, sort and filter controls, show a one-line orientation sentence from a versioned template, for example "Money sent by Vellquoin Seedworks · 2 steps · all recorded dates". Then the diagram.
- Offer two plain entry questions as the first choice on the page: "Where did the money go?" and "Who funded this?". They map to the existing outgoing and incoming transfer modes.
- Replace the inspector, branch navigation and path-trace cards with one docked detail panel beside the diagram on wide screens and as a bottom sheet on narrow screens. Selection stays in the URL (`inspect`), so every selection is a shareable link that works without JavaScript and prints.
- The panel shows, for a selected organization: its standardized attributes (4.4), received and sent totals within the current view, its stated objective, and links to its profile and evidence. For a selected transfer: the two-sided comparison (4.4), its documented details, and links to evidence.
- Move the long legend and caption text into the panel as on-demand detail. The printable caption remains.
- On narrow screens, show the traced path chain and a list view first, with the diagram behind a toggle.
- The relationship table stays below as the accessible equivalent.

**Tests:** selection survives reload and sharing; the page works without JavaScript; the panel and the table carry the same facts; axe passes at 390 and 1440 pixels in both color modes.

## 4.2 Focus, trail and breadcrumbs

**Problem:** Readers need to branch outward, keep their place and come back.

**Build:**

- Expanding from a node opens its additional relationships, up to the second order from the original anchor, using the existing branch parameter and limits.
- The selected node and its direct links render at full strength. The route back to the original anchor stays highlighted as a trail. Everything else dims. The anchor never dims.
- A breadcrumb row above the diagram lists each step from the anchor. Any step can be reopened. Breadcrumbs live in the URL.
- Hovering over or focusing a node isolates its links without changing the selection.
- A jump control searches the names currently drawn and selects the match.

**Tests:** breadcrumbs reproduce from the URL; second-order limits hold; keyboard focus isolates links; dimming never hides a node from the accessible list.

## 4.3 Diagram content

**Build:**

- Under the focus node and its neighbors, show the stated objective in at most two lines, truncated with the full text in the panel. Show nothing under a node without a recorded objective.
- Encode amount by line thickness (decision 1.4). Register the step boundaries per currency as method parameters.
- Collapse transfers below a registered share into an expandable "N smaller transfers" line (Addendum 3 §4.4).
- Draw undisclosed sources as explicit "not disclosed" nodes.
- If a transfer carries a publisher category code, show its label on the line.
- Transfer purposes (FEC disbursement purpose, independent-expenditure purpose and support or oppose indicator, IRS Schedule I grant purpose) are quoted publisher fields on that transfer only. Never carry a purpose along a path or say that upstream money paid for a downstream activity unless the filing records an earmark. Importing these fields needs a terms record first. Build on synthetic records.

**Tests:** thickness steps reproduce from the registered parameters; currencies never share a scale; undisclosed amounts never render as the smallest step; purposes never appear on edges other than their own.

## 4.4 Standardized attributes and pairwise comparison

**Problem:** A reader should see a disconnect between paired organizations without the site naming it.

**Build:**

- Register an attribute set per organization type in the metric registry. For committees, start with: name as filed; stated objective or focus code; formation date and age at first spending; spending against disclosed funding (4.5); share of receipts from the top source; committee layers between the organization and original funders (4.4, trace); shared infrastructure counts (4.6); candidates supported and opposed, as filed. Other types use their documented equivalents, and missing attributes say "not applicable" or "not collected".
- Show these as one compact attribute strip, identical in the diagram panel, profiles, search results and watch feed items.
- Place each numeric attribute as a dot on a strip of all comparable organizations in the same edition, scope and period, with the population size. Below a registered minimum population, show "not enough records to compare".
- When a transfer is selected, show the payer and recipient side by side with the same rows in the same order.
- Trace to original funders: follow committee-to-committee receipts back to the first non-committee sources and show receipt shares at each layer, for example "received 38% of its receipts from A, which received 100% of its receipts from B". Receipts only. Proportional attribution remains a deferred founder decision.
- Show a timeline for each committee with formation, first receipt, first spending, scheduled dates from official calendars, and donor disclosure dates.

**Tests:** every attribute cites its records and method version; the strip population matches the stated scope; pairwise rows always align; trace wording never states that one funder paid for another's spending.

## 4.5 Disclosure timing

**Build:**

- Spending against disclosed funding: for every committee, all year, show spending reported so far, funding disclosed so far, and the date the next scheduled report is due, from the publisher's reporting calendar recorded as a source.
- The view on a chosen day: every organization page can show what was on file at a chosen comparison day beside what is on file now, using the existing data edition and comparison day.
- Close the loop: when later filings disclose funding for earlier spending, record a dated fact linking the earlier gap to the later disclosure.
- Stamp every fact with its publisher filing time and the time the site first published it.
- Show "data current through" on every page and feed.

**Tests:** gaps recompute per edition; the comparison day never shows records filed after it; amended filings preserve history; timing statements carry the Addendum 2 §4.3 notice.

## 4.6 Shared infrastructure, contributors and identifiers

**Build:**

- Retain from registration and report filings, for committees: treasurer, custodian of records, registered address, bank, and payees of independent expenditures and disbursements.
- Organizations (payees and banks that are organizations by the publisher's entity type field) appear by name and identifier. Individuals and addresses are stored only as keyed one-way codes: HMAC-SHA-256 over a registered normalization, with a secret key held outside the repository and the database. Never store the plaintext.
- For each item show "shared with N committees" with the list of those committees, and the number of committees the item serves overall, so a vendor serving hundreds of committees reads as ordinary.
- Contributor counts: "N individual contributors gave to both A and B", grouped on exact matches of normalized name, ZIP code and employer as filed. Show a sorted bar of amounts per contributor and the share held by the largest contributors. Each contributor links to their line items in the source filings. Disclose the grouping rule and its limitation that one person filing under two employers counts twice.
- Show official identifiers beside every organization name: FEC committee and candidate IDs, EIN, SEC CIK and state registration numbers where published. Matching stays on identical identifiers in the same namespace.

**Tests:** no plaintext name or address of an individual exists in any table, log or export; the key never appears in the repository; codes reproduce from the same key; counts reconcile to the linked line items.

## 4.7 Mechanism labels

**Build:** extend Addendum 3 §4.3 with candidate labels, each a registered method with thresholds shown to readers: "formed within N days of first spending", "donors first disclosed after a scheduled election", and the existing "single-source committee" and "multi-step chain". Build to provisional thresholds on synthetic data. Label names describe mechanics only and pass the wording check. Labels appear as neutral badges on nodes and in the attribute strip, each linking to its explainer.

**Tests:** boundary cases at every threshold; labels apply to every qualifying organization; no manual labelling path.

## 4.8 Watch feeds

**Build:**

- An Atom feed for every organization, race and saved filter scope, listing new filings and records in that scope, each with its standardized attribute strip and links. A feed item may state the time remaining until a scheduled date from an official calendar (decision 1.6).
- No accounts, email addresses or stored searches. A private watch page can encode a reader's choices in its own URL.
- Generate organization and race feeds once per data edition as static files. Version every feed by data edition for conditional requests. Custom filter feeds accept only registered filter fields in a canonical order and are cached until the next edition. Rate-limit per client. Support WebSub notification optionally.
- Collect no analytics on feed or watch-page requests. Keep server logs short-lived.

**Tests:** feeds rebuild only on a new edition; conditional requests return 304; triggers are identical for every organization and candidate; each feed route meets its volume budget.

## 4.9 Fixtures and acceptance cases

**Build:**

- Synthetic replicas of these structures, each replicated for organizations from at least two different sides or causes: a committee formed shortly before spending, funded mainly by one committee, disclosing its donors after a scheduled election; a nested chain where one new committee is the sole funder of another; committees sharing a treasurer and vendors; a vendor that serves many unrelated committees; a transparent long-standing committee as a contrast.
- A private acceptance procedure, documented without naming real entities, for checking the same features against a bounded local sample of real filings under existing terms.

**Tests:** each replica surfaces through the same features at the same prominence; no feature fires for one side only; no fixture or test names a real organization or person.

---

# 5. RULES ACROSS THIS ADDENDUM

- **Facts only.** No interface text, label or template states motive, cause, coordination or wrongdoing. The wording check applies to every new string.
- **Neutral styling.** No warning colors, icons or alarm styling for any attribute, label or position on a distribution.
- **Consistency.** Every feature applies to every organization that meets its rule. Nothing is featured, selected or excluded by hand.
- **Design system.** New UI composes registered components and binds presentation to slots and tokens. Nothing hand-rolled.
- **Accessibility.** Every visual has an equivalent text form. The table and lists carry everything the diagram shows.
- **Shared views and exports** carry the data edition, comparison day, method and label versions, and distribution scope.

---

# 6. UPDATE THE PLAN, ROADMAP, SPEC AND STANDING INSTRUCTIONS

1. **`docs/implementation-plan.md`:** add 4.1 to 4.9 as sequenced checkpoints with states.
2. **`ROADMAP.md`:** add an explorer and disclosure row to "Delivery status". Add the Section 7 rows.
3. **`docs/spec.json`:** revise the network explorer, profiles, privacy, ingestion scope and API sections for this addendum, attach the notes listed in Section 2, render, and record a revision for each change.
4. **`docs/methodology.md`:** add the attribute sets, distribution placement, thickness steps, trace wording, disclosure timing, keyed codes and grouping rule, label definitions and feed behaviour.
5. **`docs/privacy.md`:** record decision 1.5, keyed codes, retention and the no-analytics rule for feeds.
6. **`AGENTS.md`:** add briefly: equal weight of before and after; no composite scores; individuals as counts; spec maintenance. Keep the file under 32 KiB.
7. **`docs/founder-actions.md`:** apply Sections 1 and 7.

---

# 7. DEFERRED ITEMS, TRIGGERS AND FOUNDER DECISIONS

| Item | Trigger | First step when triggered |
| --- | --- | --- |
| Email watch notices | Feed uptake reviewed after public deployment | Founder decision; email stored apart from the watchlist under a random token, link-only messages, expiring watchlists, no analytics |
| Scheduled daily filing updates | Before any public deployment that shows disclosure timing | Terms record for each feed at founder review, then a scheduled connector |
| Corporate focus codes from SEC industry classifications | When corporate funders are imported | Terms record and crosswalk extension with a version change |
| Base rates of words in committee names | Founder request | Founder decision; a counting method that never classifies focus |
| Real individual contributor import | Existing ingestion-scope gate | Founder approval under that gate, then keyed-code import only |

| Decision | Default in force until then | Decide-by trigger |
| --- | --- | --- |
| Thresholds for the new mechanism labels (4.7) | Provisional values in the metric registry | Before any public deployment |
| Thickness step boundaries (4.3) | Provisional per-currency terciles of the edition | Before any public deployment |
| Distribution minimum population (4.4) | Provisional value in the metric registry | Before any public deployment |

If your work would cross a trigger, stop before crossing it, report it and wait for founder approval.

---

# 8. REPORT

End with a report containing:

1. The state of the branch and specification tooling when you started.
2. The audit table from Section 3.
3. For each item 4.1 to 4.9: what was built, what completed work was revised, the spec nodes changed and notes attached, and the tests added.
4. Every provisional default you built to, with its decision record and decide-by trigger.
5. Node ids added for notes §12 to §17, if you could not update the private companion yourself.
6. The full contents of `docs/founder-actions.md`. State plainly whether any founder decision is needed now.
7. "Raised in advance": requirements, risks and decisions you can foresee that no instruction has covered, each with a proposed trigger and first step.
8. The exact commands run and their results, including `make test` and the production-build browser suite at 390 and 1440 pixels in both color modes.
9. Anything not completed, with the reason.
10. Any trigger that has fired or is close.

Do not report a check as passing unless you ran it. Do not report an item as complete when only part of it exists.
