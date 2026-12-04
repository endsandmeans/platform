# ENDS & MEANS
## Addendum 2: Product definition, trust and founder exposure

See [Addendum 3](003-public-layer.md) for the first-user decision (§7.1) and the amendment to the objective evidence rule (§4.2).

**Applies to:** endsandmeans/platform
**Status:** Permanent. Commit this file unchanged as `docs/addenda/002-product-definition-trust-and-exposure.md`.
**Relationship to earlier instructions:** This adds to `docs/spec.md`, the UI governance instructions and Addendum 1. Where they conflict, this addendum wins and you update the earlier documents to match.

---

# READ FIRST: HOW TO WORK WITH THIS ADDENDUM

This section is your working instruction. Everything you need to decide how to proceed is here. Do not ask the founder which path to take.

## Read all of it before doing anything else

Section 4 changes what the homepage is built on and what Addendum 1 builds in its claim templates and metric registry. Read this whole file before continuing any other work.

## Order of work

1. Commit this file at the path above.
2. If an Addendum 1 item is in progress, finish that one item and commit it.
3. Build Section 4 (product definition). It reshapes work that Addendum 1 and the UI governance instructions would otherwise build twice.
4. Complete every remaining Addendum 1 Section 5 item, applying Section 4 as you go.
5. Build Section 5 (bias and trust) and the buildable parts of Section 6 (exposure).
6. Write the documents in Sections 6 and 7 that are yours to write, and record the founder's items with their triggers.
7. Audit completed work (Section 2) and update the plan, roadmap, spec and AGENTS.md (Section 3).
8. Report (Section 9).

If `docs/addenda/001-foundations-and-source-terms.md` is not in the repository, say so at the top of your report and carry on with this addendum. Items here that depend on Addendum 1 name the dependency. Where the dependency is missing, build the smallest version of it that the item needs and note it.

## Work in resumable steps

- Finish one item completely, with its revisions to completed work and its tests, before starting the next.
- Commit after each item. The repository must build and pass its tests at every commit.
- Update each item's status in `docs/implementation-plan.md` as you go, so a later session can resume from the plan alone.
- When you start a session and find this addendum partly implemented, continue from the first unfinished item. Do not restart.

## Pull requests

Pull request #1 has been merged into `main`, and later commits sit on the same branch.

- Put the work done since that merge, and all work under this addendum, in a new pull request.
- Do not push to `main`. Do not merge. Do not deploy. Merging is the founder's action.

## Founder decisions wait until they are needed

The founder is still learning what this system is. Do not put a decision in front of the founder before it is needed.

- Nothing in this addendum requires a founder decision today.
- Every founder decision has a **decide-by trigger**: the last point at which work can continue without it. Until then, build to a reversible default and keep going.
- Never stop, and never ask, because a decision is open. Stop only when your next step would cross that decision's trigger.
- When a trigger is close, raise the decision then, with what the built system now shows, the options, the consequences and a recommendation.
- Keep `docs/founder-actions.md` ordered by trigger, with a first section titled "Nothing needed yet" listing open decisions, the default in force and the trigger for each.
- Add this rule to AGENTS.md.

## Parts of Addendum 1 are replaced

The copy of Addendum 1 in the repository asks for founder decisions earlier than needed and blocks ingestion until the founder approves terms records. This addendum replaces those parts. Apply the replacements below, revise anything already built to the old rules, and add one line at the top of `docs/addenda/001-foundations-and-source-terms.md` pointing here. Leave the rest of that file as it is.

**Replaced: the working instruction that ingestion stops until founder approval.** Source terms do not block local work on bounded samples of official government records.

**Replaced: the review levels in Addendum 1, Section 4.** Use these.

- **None:** no terms record. Ingestion is blocked.
- **Prepared:** you filled in the record from the source's published terms. Allows bounded local samples from official government sources. Nothing from the source appears on a public deployment or in an export.
- **Founder review:** the founder read the terms and approved the record.
- **Legal review:** a qualified lawyer reviewed the record.

Founder review is needed only at these triggers:

- Before importing more than a bounded sample from the source.
- Before ingesting any source that is not an official government publisher.
- Before any data from the source appears on a public deployment or in an export.

Legal review is needed only at the pre-launch gate and the other points Addendum 1 lists with it.

**Replaced: the connector gate in Addendum 1, item 5.1.** A connector refuses to run without a terms record, and refuses any import that passes one of the triggers above without the review that trigger requires. The FEC and IRS records sit at "prepared". Relabel any record marked "awaiting founder review". Real records already imported from bounded samples stay available in local development.

**Replaced: Addendum 1, Section 6.** None of its decisions is needed now.

| Decision | Default in force until then | Decide-by trigger |
| --- | --- | --- |
| Contributor terms: sign-off, contributor agreement or neither | Outside contributions are not merged | Before merging the first contribution from anyone other than the founder |
| Policy for publishing people | The strict rules in Addendum 1, item 5.15 | Before publishing any person from real records, or importing any record type whose main subject is individuals |
| Project name clearance | Name and branding stay in central configuration | Before registering a domain, commissioning brand assets or any public deployment |
| Founder review of a source's terms record | Record stays at "prepared", bounded local samples only | The triggers above |

If you already drafted options documents for these, keep them, mark them "not needed yet" and list them in `docs/founder-actions.md` under "Nothing needed yet".

Update the plan, roadmap, spec and AGENTS.md wherever they repeat the replaced rules.

## Provisional defaults: build them, do not wait

Several items need a founder decision. Waiting would stall the work, so each one has a **provisional default**.

- Build to the provisional default now.
- Record each default in a short decision record under `docs/decisions/`, marked "provisional", stating the default, the alternatives, how to change it and its decide-by trigger from Section 8.
- Keep each default contained in one registry, configuration file or module, so changing it later is a small change.
- Never present a provisional default as a settled project position in public-facing text.

## Things only the founder can do

Some items cannot be done by you: account settings, legal advice, insurance, conversations with users.

- Do not attempt them and do not approximate them.
- Collect every one into a single file, `docs/founder-actions.md`, ordered by trigger: the action, why it matters, the trigger, the default in force until then, and the exact steps where steps exist.
- Reproduce that list in your report.
- Each time you find another action only the founder can take, add it to that file. This is a standing rule, and it goes in AGENTS.md.

## Flag ahead, as a standing rule

From now on, do not wait to be asked about gaps.

- At the start of each session, and before starting any new area of work, list the requirements, risks and decisions that area will raise, including ones no instruction has mentioned.
- Put them in the report under "Raised in advance", each with a proposed trigger and first step.
- Add this rule to AGENTS.md.

## Research rules for this addendum

Section 7 asks you to describe outside projects and data sources.

- Use only official pages you can open in this session. Record the URL and the date accessed.
- Where you cannot verify something, write "not verified". Do not fill gaps from memory.
- Do not ingest, copy or republish any outside project's data. This is a description only.

## The repository is public

- Never commit real-record data files, database dumps, or screenshots or pull request text that show real organizations or people.
- Fixtures, tests, documentation and examples stay synthetic.

---

# 2. AUDIT AND REVISE COMPLETED WORK

Bring finished work into line with this addendum.

1. Review the migrations, importer, fixtures, tests, web application and documentation against Sections 4, 5 and 6.
2. Produce an audit table: file or component, the item it conflicts with, and the revision made.
3. Revise the work. Do not leave old and new approaches side by side.
4. Change the schema through new forward migrations and backfill existing rows.
5. Update or add tests for every revision.
6. If a revision cannot be completed in this session, say so in the report with the reason.

Known conflicts to check first. This is a starting point, not the full audit.

- The homepage has a "Campaigns" panel as a primary discovery object, ordered by campaign membership.
- `api.campaign_totals` computes financial totals only for a campaign boundary.
- `objective` and `outcome` exist as entity types with no rule about where they may come from.
- `coordinates_with` and `controls` exist as relationship types. Confirm nothing derives them.
- Relationships display without an "as of" date or age.
- Shared links carry filters but no data version, classification legend or limitations.
- No reconciliation of import results against the publisher's own figures.
- Synthetic fixtures model campaigns as the main structure.

---

# 3. UPDATE THE PLAN, ROADMAP AND STANDING INSTRUCTIONS

1. **`docs/implementation-plan.md`:** add every buildable item here as sequenced work, merged with the remaining Addendum 1 items in the order set out above.
2. **`ROADMAP.md`:** add every Section 8 item to the "Deferred items and triggers" table, and add the Section 8 conditions to the "Pre-launch gate".
3. **`docs/spec.md`:** revise the sections on the homepage, campaign-centric discovery, campaign profiles, objectives, outcomes, beneficiaries and the no-AI requirement so they match Section 4. Remove any statement that the homepage's primary objects are campaigns.
4. **`AGENTS.md`:** add, briefly, the standing rules from the working instructions (founder actions file, flag ahead) and the Section 4 definitions. Keep the file under 32 KiB.
5. **`docs/methodology.md`:** add the network definition, the rules for objectives and outcomes, the computation boundary, staleness and reconciliation.
6. Do not list an item as complete when only its first step exists.

---

# 4. PRODUCT DEFINITION

## 4.1 Networks replace campaigns as the primary discovery object

**Problem:** The homepage is built around campaigns. No public filing declares a campaign. With no curated list, and with clusters barred from being treated as campaigns, real data leaves the main discovery object empty.

**Trigger:** met. The homepage already depends on it.

**Provisional default:**

- The primary discovery object is a **network**: an anchor entity together with the entities connected to it by documented relationships, within a stated depth, period and geographic scope.
- Networks are computed, not curated. The anchor entities shown on the homepage are selected and ordered by a registered metric (Addendum 1, item 5.12), such as documented transfers in the selected period or number of documented relationships.
- The interface always shows the metric, the depth, the period and the scope that produced what is on screen, and lets the user change them.
- A network is described as a set of documented connections. It is never described as a campaign, a group, an effort or a coordinated activity.
- **Campaign** is reserved for an effort that a source explicitly declares, with that source cited. Campaign pages remain, the homepage does not depend on them, and an empty campaign list is a normal state.
- Financial totals work over any stated network boundary, not only a campaign. Replace the campaign-only totals function with a boundary-based one. The double-counting rules still apply.
- Whole-graph cluster detection stays deferred (Section 8).

**Revise:** the homepage, its ordering, the totals function, the fixtures, the tests and the spec.

**Tests:** the homepage is populated when no campaign exists; changing metric, depth, period or scope changes the result; a network is never labeled a campaign.

## 4.2 Objectives come only from quoted text and published codes

**Problem:** "Ends" has no structured public source. Without AI, the platform cannot summarize or interpret objectives.

**Trigger:** met. `objective` is already an entity type.

**Provisional default:** an objective may be recorded only in these two forms.

- **Quoted statement:** the exact words of a source, such as a mission statement in a filing, shown as a quotation with its citation. It is never paraphrased, shortened in a way that changes meaning, or summarized.
- **Published code:** a classification the source itself assigns, such as an issue code, a category code or a support or oppose indicator, shown with the publisher's own label and definition.

Rules:

- No objective is inferred from funding, relationships, activities, names or associations.
- Quoted statements are searchable as text. Search does not interpret them.
- Where no objective is recorded, show "not collected" or "not disclosed", whichever is true.
- A difference between a funder's stated objective and a recipient's activity is shown as two separate cited facts. The platform draws no conclusion from it.
- Follow each source's terms when displaying quoted text.

**Tests:** an objective cannot be published without a quotation or a published code and a citation; no code path creates an objective from relationships.

## 4.3 Outcomes are recorded events with no causal link

**Problem:** Showing outcomes and beneficiaries beside funding implies the funding caused them.

**Trigger:** met. `outcome` is already an entity type.

**Provisional default:**

- An outcome is a recorded event from an official source: an election result, a vote, a bill's status, a regulatory action, a case disposition, a contract award.
- The platform never asserts that an activity, payment or network caused or contributed to an outcome.
- Outcomes appear on timelines and in profiles as dated events. Where an outcome is shown near financial activity, a standing note states that the display shows timing only and does not establish cause.
- A "beneficiary" or "potentially benefits from" relationship is published only when a cited source states it, and it is classified by that source's type. The platform never derives one.
- No metric combines funding with outcomes into a measure of success or effectiveness.

**Tests:** no relationship type linking an activity to an outcome can be created without a source that states it; the standing note appears wherever outcomes and financial activity share a view.

## 4.4 The computation boundary

**Problem:** "No runtime AI" does not say what is allowed during ingestion, or whether optical character recognition and statistical matching count.

**Trigger:** met. Entity resolution and future sources both depend on it.

**Provisional default:**

- **Allowed anywhere:** rule-based parsing, exact and normalized string matching, SQL, graph algorithms, classical statistics. Every method must be deterministic, versioned, documented and reproducible from the same inputs.
- **Not allowed anywhere in the product, at runtime or in ingestion:** large language models, generative models, learned embeddings, and trained classifiers used to produce or decide facts, matches, classifications or summaries.
- **Optical character recognition:** deferred (Section 8). It requires a founder decision before first use.
- AI may still assist development, testing and documentation, as the spec says.
- Add a check in continuous integration that fails if a dependency or network call for a model service appears in the application or ingestion code.

Write this into `docs/methodology.md` and AGENTS.md.

---

# 5. BIAS AND TRUST

## 5.1 Published source-selection criteria

**Problem:** Whichever sectors are ingested first will look like the most influence. Source choice is the largest bias in the platform.

**Trigger:** met. Two sources are already chosen.

- Draft `docs/source-selection.md`: neutral criteria for choosing and ordering sources. Suggested criteria: official primary source, machine-readable, terms permit the intended use, breadth across sectors and viewpoints, and coverage that offsets an existing imbalance.
- Mark it "provisional". The founder confirms or changes it before a third source is chosen, not now.
- Record, for each existing source, how it meets the criteria.
- The coverage page lists what is included, what is not yet included and which kinds of activity have weaker disclosure requirements, so absence is not read as inactivity.
- No source is chosen because of the organizations, causes or viewpoints it would expose.

## 5.2 Reconciliation against the publisher's own figures

**Problem:** A parsing or accounting error can go unnoticed and be published as fact.

**Trigger:** met for record counts. Met for financial totals when transaction data is first imported.

- Each connector declares the publisher's own control figures where they exist: record counts, and summary totals for filings that report them.
- After each import, compare the platform's results with those figures and store the comparison.
- Show the reconciliation status on the coverage page.
- A mismatch beyond a documented tolerance flags the import run and marks affected totals as unreconciled wherever they are displayed.
- Build the mechanism now and apply it to record counts for the existing imports. Apply it to financial totals as part of the first transaction import.

**Tests:** a deliberately altered import fails reconciliation and its totals display as unreconciled.

## 5.3 "As of" dates and age on every relationship

**Problem:** A relationship documented years ago can look current.

**Trigger:** met. Relationships are already displayed. Depends on Addendum 1, item 5.4.

- Every relationship displays the date of the most recent source that documents it, at that date's true precision, labeled "last documented".
- The platform never states that a relationship is current unless a source covering the present period documents it.
- Relationships older than a registered threshold are visibly marked as older records. The threshold is a registered, documented value.
- A relationship with no date shows "date unknown".
- Date filters and the default period are stated on screen.
- Never use color alone for this.

## 5.4 Shared views carry their context

**Problem:** A graph taken out of context reads as an accusation.

**Trigger:** met for links and page metadata. Image and file exports are deferred (Section 8).

- Every shareable URL encodes the filters, depth, period, scope and data version that produced the view.
- Page titles, descriptions and social preview metadata are neutral and include the evidence classification and the limitation that connections do not establish coordination, control or intent.
- Every graph view carries a visible caption inside the graph component: what the edges represent, the classification legend, the period, the data version and the limitation. It stays visible in print.
- Preview metadata never names a relationship more strongly than its classification allows.

## 5.5 Independent review and disclosure of how the software is built

**Problem:** All code so far was written by an AI coding agent with no independent human reviewer. A platform that depends on accuracy cannot rest on that alone.

**Trigger:** met for the preparation. The review itself is a pre-launch condition.

- Prepare a review packet under `docs/review/`: the financial accounting rules with worked examples, a schema diagram, the list of invariants the system enforces, where each is tested, and known limitations. Write it for a human reviewer who has not seen the code.
- Add property-based tests for the accounting invariants, such as external, internal and outgoing amounts reconciling to gross, and amended filings never being counted twice.
- Draft a short public statement of how the software is built, including the use of AI coding tools in development and their absence at runtime. Do not publish it. Founder approval is needed only before a public deployment.
- Add to `docs/founder-actions.md`: arrange an independent human review of the accounting logic, the schema and the claim statement templates. Trigger: before any public deployment with real data.

---

# 6. FOUNDER EXPOSURE

You cannot resolve these. Build the parts marked for you and put the rest in `docs/founder-actions.md`.

## 6.1 The founder is personally the publisher

**Problem:** Until a legal entity or fiscal sponsor exists, legal risk from naming real organizations falls on the founder as an individual.

- **For you:** add a continuous integration check that fails on database dumps, raw source files and data files above a small size limit outside the synthetic fixtures directory.
- **For the founder:** take legal advice on personal exposure, entity formation or fiscal sponsorship, and media liability insurance. Trigger: before any public deployment with real data.

## 6.2 Single points of failure

**Problem:** The GitHub organization, the future domain and all credentials depend on one person.

- **For you:** add a `CODEOWNERS` file and draft `docs/operations/continuity.md`.
- **For the founder,** with exact steps written into `docs/founder-actions.md`:
  - Require two-factor authentication for the GitHub organization.
  - Store recovery codes somewhere other than the primary device.
  - Add a second organization owner or a documented recovery path.
  - Add a ruleset on `main` requiring a pull request and passing checks.
  - Keep an inventory of accounts and secrets.
- Trigger: before anyone else is given access, before a domain or hosting account is created, or before any public deployment, whichever comes first. These take minutes and can be done at any time before then.

## 6.3 Cost before scale

**Problem:** Full campaign finance and nonprofit filing data is large, and no one has estimated what it costs to hold and serve.

**Trigger:** before the first import beyond bounded samples. The estimate itself is cheap, so write it now.

- Write `docs/operations/cost-estimate.md`.
- Measure stored bytes per record from the existing samples and the volume test (Addendum 1, item 5.9).
- Extrapolate to one full election cycle of committee data and one full year of nonprofit filings, using record counts and file sizes the publishers state. Cite them.
- Estimate database size, raw archive size and index size, and the monthly cost range for self-hosting at that size. State every assumption.
- Do not create accounts or purchase anything.

## 6.4 Publishing about candidates near elections

**Problem:** Publishing about candidates close to an election carries legal sensitivity, and more so if the project later seeks charitable status.

- **For you:** add no election-specific features. The same methodology applies at all times.
- **For the founder:** take legal advice on publishing about candidates near elections, and on the limits charitable status would place on the platform. Trigger: before any public deployment, and before seeking charitable status.

---

# 7. STRATEGY

## 7.1 First user

**Problem:** Journalists, researchers and the general public need different things. Without a first user, feature breadth is a guess.

**Decide-by trigger:** when the foundation work in both addenda and the MVP acceptance criteria are complete, and the next feature phase has to be chosen. Not before.

- Until then, keep building the current plan, which is not specific to any audience.
- Do not write the options document now. When the trigger is close, write `docs/decisions/first-user.md` from what the working system shows: the candidate audiences, what each needs first, what each would deprioritize, and a recommendation.
- Do not choose.
- Record it in `docs/founder-actions.md` under "Nothing needed yet", with a note that talking to a few people from the likely audience would help at that point.

## 7.2 Existing projects

**Problem:** Other organizations already publish parts of this. Rebuilding what exists wastes effort, and their data may come with terms.

**Trigger:** met. It affects which sources come next.

- Write `docs/landscape.md` under the research rules above.
- For each relevant existing project: what it covers, how its data is licensed, whether it offers bulk data or an interface for programs, where it overlaps this platform and where this platform differs.
- For each, state one of: possible data source (subject to a terms record), possible partner, or reference only.
- Do not integrate any of them. Each would need a terms record at founder review first.

---

# 8. DEFERRED ITEMS, TRIGGERS AND GATE ADDITIONS

Add these rows to the roadmap's "Deferred items and triggers" table. Do not build them now.

| Item | Trigger | First step when triggered |
| --- | --- | --- |
| Whole-graph cluster detection | After full transaction data is loaded, the metric registry exists and reconciliation passes | One documented, versioned, tested algorithm whose output is labeled as a computed cluster |
| Optical character recognition | When a needed source exists only as scanned documents | Founder decision on the computation boundary, then a fixed-version open-source engine with output labeled as machine-extracted and held for review |
| Reconciliation of financial totals | With the first transaction import | Publisher control totals declared in that connector |
| Image and file export of graphs | When any export of a view is added | Caption, legend, data version and limitation embedded in the exported file |
| Embeddable views | After the pre-launch gate | Embeds that carry the same caption and link back to the full evidence |
| Audience-specific features | After the founder decides the first user | The first workflow for that audience |
| Integration of an outside project's data | After the landscape review and a terms record at founder review | Connector manifest and terms record |
| Measured accuracy of entity matching | When matching goes beyond exact identifiers | A labeled test set and a reported error rate |

Add this table to the roadmap as "Founder decisions and when they are needed". None is needed now.

| Decision | Default in force until then | Decide-by trigger |
| --- | --- | --- |
| Networks as the primary discovery object (4.1) | The provisional default | Before any public deployment |
| Rules for objectives (4.2) | The provisional default | Before importing the first source that carries objective text or codes |
| Rules for outcomes (4.3) | The provisional default | Before importing the first source of outcome events |
| Computation boundary (4.4) | The provisional default | Before any method outside the allowed list is needed, including text recognition |
| Source-selection criteria (5.1) | The provisional draft | Before a third source is chosen |
| Statement of how the software is built (5.5) | Drafted, unpublished | Before any public deployment |
| First user (7.1) | The current audience-neutral plan | When the next feature phase has to be chosen |
| Legal entity or fiscal sponsor (6.1) | None | Before any public deployment with real data, or before accepting money |

Add these conditions to the roadmap's "Pre-launch gate".

- An independent human reviewer has reviewed the accounting logic, the schema and the claim statement templates.
- The founder has confirmed or changed every provisional default in Section 4 and the source-selection criteria.
- The founder has taken legal advice on personal exposure and on publishing about candidates near elections.
- A legal entity or fiscal sponsor exists, or the founder has decided in writing to proceed without one.
- The organization account safeguards in item 6.2 are in place.
- The statement of how the software is built is approved and published.
- Reconciliation passes for every source whose totals are displayed.

If your work would cross a trigger, stop before crossing it, report it and wait for founder approval.

---

# 9. REPORT

End with a report containing:

1. Whether Addendum 1 was present, and which of its items were complete before you started.
2. The audit table from Section 2.
3. For each item in Sections 4, 5, 6 and 7: what was built, what completed work was revised, and the tests added.
4. Every provisional default you built to, with the path of its decision record and its decide-by trigger.
5. The full contents of `docs/founder-actions.md`, opening with "Nothing needed yet". State plainly whether any founder decision is needed now.
6. "Raised in advance": requirements, risks and decisions you can foresee that no instruction has covered, each with a proposed trigger and first step.
7. Confirmation that the plan, roadmap, spec, methodology and AGENTS.md were updated, with the sections changed.
8. The exact commands run and their results.
9. Anything not completed, with the reason.
10. Any trigger that has fired or is close.

Do not report a check as passing unless you ran it. Do not report an item as complete when only part of it exists.
