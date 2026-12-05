# ENDS & MEANS
## Addendum 3: The public layer

[Addendum 4 §1.6](004-explorer-and-disclosure.md#16-watch-feeds-replace-election-timed-alert-restrictions-for-user-choices) amends §1.4 for reader-chosen watch feeds.

**Applies to:** endsandmeans/platform
**Status:** Permanent. Commit this file unchanged as `docs/addenda/003-public-layer.md`.
**Relationship to earlier instructions:** This adds to `docs/spec.md`, Addendum 1 and Addendum 2. Where they conflict, this addendum wins and you update the earlier documents to match.

---

# READ FIRST: HOW TO WORK WITH THIS ADDENDUM

This section is your working instruction. Do not ask the founder which path to take.

## What this addendum is for

The evidence layer is built: citations, reconciliation, versioned assertions and launch gates. Nothing yet serves a reader with no research background. This addendum adds the **public layer**. It lets a casual reader see who paid, through whom, and for what; gives that route a name; and explains why groups generally use it. Every statement links down to the evidence layer. The public layer adds no causal claims about specific entities and no AI.

## Order of work

1. Commit this file unchanged at the path above. Add one line at the top of `docs/addenda/002-product-definition-trust-and-exposure.md` pointing here for §7.1 and the amended §4.2.
2. The F2 incremental publication experiment is paused at checkpoint 1. Do not start it now. If uncommitted work from it exists, bring it to a clean, passing commit and keep the plan's resume note accurate. F2 remains required before any larger real import, under its existing trigger.
3. Record the founder decisions in Section 1.
4. Audit and revise completed work (Section 2).
5. Build Section 4 in order, 4.1 to 4.7. Each item builds on the one before.
6. Apply Section 5 throughout and add its checks to continuous integration.
7. Update the plan, roadmap, spec, methodology, AGENTS.md and founder actions (Section 3).
8. Report (Section 7).

## Work in resumable steps

- Finish one item completely, with its revisions to completed work and its tests, before starting the next.
- Commit after each item. The repository must build and pass its tests at every commit.
- Update each item's status in `docs/implementation-plan.md` as you go.
- If you find this addendum partly implemented, continue from the first unfinished item. Do not restart.

## Pull requests

- Keep working on `feat/session-1-data-foundation`, or a branch from it, in a pull request.
- Do not push to `main`. Do not merge. Do not deploy. Merging is the founder's action.
- Commit `9dc951c` (expanded landscape scan) is founder-directed work on this branch. Keep it.

## Rules that carry over

Everything in Addendum 2's working instruction still applies: founder decisions wait for their triggers, provisional defaults, the founder actions file, flag ahead, the research rules and "the repository is public". Build everything in this addendum on synthetic fixtures. Real data reaches the public layer only through the existing gates.

---

# 1. FOUNDER DECISIONS RECORDED

These are decided, not provisional. Write each as a decision record under `docs/decisions/`.

## 1.1 First user: the general public

Decided 2026-12-04, ahead of its trigger. The first user is a member of the public with no research background. They want to understand how money and influence work, starting from a question such as "who is spending on my ballot?"

- Journalists and researchers remain served by the evidence layer, one click below every public-layer statement.
- Write `docs/decisions/first-user.md` recording the decision. Do not write an options document.
- Remove first user from "Nothing needed yet" in `docs/founder-actions.md`. Update the roadmap's founder decisions table.
- The "Audience-specific features" trigger is now met. Its first workflow is the race page and the funding tree.

## 1.2 No AI-generated causation

The founder considered and rejected an AI-generated "what might be causation" section with confidence levels.

- Reasons: it needs runtime AI (spec §22, Addendum 2 §4.4). It asserts cause (Addendum 2 §4.3). Model confidence is uncalibrated. Results are not reproducible. It exposes the founder, as publisher, to defamation claims.
- Do not build any feature that states, ranks or scores the motive or cause of a specific organization's or person's activity.
- Explaining why organizations in general use a mechanism is allowed, under 4.5.

## 1.3 Amendment to Addendum 2 §4.2

§4.2 shows a funder's stated objective and a recipient's activity as two separate cited facts and draws no conclusion. That stays true for intent.

In addition, the platform may show a computed **focus comparison** between two entities' publisher-assigned codes, under the rule in 4.2 below, with the platform-wide base rate beside it.

- It states only whether the codes fall in the same published category.
- It never says "unrelated", never characterizes intent and is never derived from free text.

## 1.4 Reading of Addendum 2 §6.4

Race pages are not election-specific features. A race is a scope, like a geography or a period.

- The same methods, wording and ranking apply all year.
- Add no countdowns, election-timed alerts, emphasis by closeness to election day, or predictions.
- The founder's legal advice on publishing about candidates near elections is still required before any public deployment.

---

# 2. AUDIT AND REVISE COMPLETED WORK

Follow the procedure in Addendum 2 §2: review, produce an audit table (component, conflicting item, revision made), revise without leaving old and new approaches side by side, change the schema only through forward migrations with backfill, and add tests for every revision.

Check these first. This is a starting point, not the full audit.

- **Homepage.** It opens on ranked networks with metric, depth and period controls. Under 1.1 and 4.7 it must open on the public layer. The network explorer stays available as the research view.
- **Claim templates.** `apps/web/ui/claim-templates.json` covers single relationships. 4.1 extends it to multi-step summaries. Existing templates keep their versions.
- **Synthetic fixtures.** They lack contests and candidates, independent expenditures with support or oppose indicators, intermediaries with concentrated funding, multi-step chains, published focus codes, and entities with no stated focus. Add them under 4.2 and 4.6.
- **Profiles.** They show objectives and transfers separately. Check that they can host the funding tree without duplicating ledger logic.
- **Landscape.** The expanded scan in `docs/landscape.md` is marked not verified. Before relying on any claim from it in a decision record, reopen the official page under the research rules and record the URL and date.
- **Volume test.** Every new public-layer route gets a budget in the million-transfer test.

---

# 3. UPDATE THE PLAN, ROADMAP, SPEC AND STANDING INSTRUCTIONS

1. **`docs/implementation-plan.md`:** add 4.1 to 4.7 as sequenced checkpoints, each with a state. Keep the F2 resume note intact.
2. **`ROADMAP.md`:** add a public-layer row to "Delivery status". Add the Section 6 rows. Update the first-user rows and the pre-launch gate.
3. **`docs/spec.md`:** revise §7 and §8 for the public entry point. Add race pages, the funding tree, pattern labels, the focus comparison and explainers. State that §4's multilayered example is served by the funding tree and pattern labels without causal claims.
4. **`docs/methodology.md`:** add the summary templates, the focus comparison rule and crosswalk, the base-rate method, each pattern-label definition, the tree traversal and allocation rule, and explainer sourcing.
5. **`AGENTS.md`:** add briefly: the first user; the public-layer wording rule; no motive or cause statements about specific entities; focus comparison only from publisher codes. Keep the file under 32 KiB.
6. **`docs/founder-actions.md`:** apply Section 1.1 and Section 6.
7. **`README.md`:** start the demonstration walkthrough from a race page.

Do not list an item as complete when only its first step exists.

---

# 4. THE PUBLIC LAYER

## 4.1 Plain-language summaries

**Problem:** A casual reader cannot read a network table or a ledger.

**Build:**

- Template-rendered sentences for a documented chain. Example: "$2.1M from Organization A reached independent expenditures opposing Candidate D through one intermediary, between March 2 and April 11."
- Templates are versioned tokens in `claim-templates.json` and the database, like the existing claim templates. No free-text generation.
- Every number, name and date links to its evidence. Each sentence links to its method.
- Time between a payment and a dated official event may be stated as arithmetic ("41 days before the primary") only with the Addendum 2 §4.3 timing notice.
- Wording follows Section 5.

**Tests:** every token resolves to a cited value; a summary cannot render with an uncited number; the wording check passes; the same input always gives the same sentence.

## 4.2 Focus comparison and base rates

**Problem:** A reader needs to see at a glance when money moves to an entity with a different published focus, without the platform judging relatedness.

**Provisional default:**

- Compare only publisher-assigned codes. Start with NTEE major groups for tax-exempt organizations. Committees and other types carry "no stated focus" unless their publisher assigns a code.
- One versioned crosswalk file maps codes to focus categories. Document it in the methodology.
- Three outcomes only: "same stated focus", "different stated focus", "no stated focus". Never "unrelated", "mismatched" or similar.
- Computed for every pair a reader can see. Never selected by hand.
- **Base rate:** beside every "different stated focus" marker, show the share of all documented transfers in the same data edition and scope that link different stated focuses, with that scope and date. Below a registered minimum count, show "not enough records to compare".
- If current sources do not carry the codes, the code source (for example the IRS Exempt Organizations Business Master File) is a new record type. Prepare its terms record and use bounded samples only. Build on synthetic codes meanwhile.

**Tests:** the crosswalk version is recorded on every marker; a missing code gives "no stated focus"; the base rate recomputes per edition and scope; no code path derives focus from names or text.

## 4.3 Pattern labels

**Problem:** A reader needs a name for a recurring mechanism to recognise it again.

**Provisional default:**

- Each label is a registered method in the metric registry: name, version, definition, parameters and tests.
- **Pass-through spending** (first label): an intermediary that received at least 80% of its receipts in the period from one source and reported spending at least 50% of its receipts on independent expenditures within 60 days of receipt.
- **Single-source committee:** at least 80% of receipts in the period from one source.
- **Multi-step chain:** three or more documented steps from an origin to an expenditure.
- Thresholds are registered parameters and are shown to the reader.
- Labels describe mechanics only. Names and descriptions pass the Section 5 wording check.
- Applied by computation to every qualifying case. Never assigned, removed or edited by hand. Suppression follows the existing privacy procedure.
- Each label links to its explainer (4.5) and shows how many cases in the edition and scope carry it.

**Tests:** boundary cases at every threshold; labels reproduce from the same edition; no manual labelling path exists.

## 4.4 The funding tree

**Problem:** The network explorer shows structure but not a route a casual reader can follow.

**Build:**

- A tree from a chosen origin following documented outgoing transfers. Default depth 3, registered.
- **Each node:** name; stated focus as quoted text or publisher code, else "no stated focus"; focus comparison against the origin (4.2).
- **Each edge:** amount, period, share of the recipient's receipts and share of the funder's outgoing transfers in the period.
- **Leaves:** the documented activity, such as an independent expenditure supporting or opposing a named candidate, or a grant purpose code. Ad topics only once an ad source exists.
- **Fungibility:** unless the source records an earmark, never say the origin's money paid for a downstream activity. Write "received $X (94% of its receipts) and spent $Y opposing Candidate D". The default is receipts-only with concentration shown. Proportional attribution is a deferred founder decision (Section 6).
- **Repeats and cycles:** render a node once; later occurrences link to it. A cycle stops at the repeated node and is marked.
- **Small edges:** collapse edges below a registered share into "N smaller transfers", expandable.
- **Undisclosed sources:** shown as "not disclosed" nodes, never omitted.
- **Accessibility:** an equivalent nested list with the same content, keyboard and screen-reader paths, and a mobile layout.
- Reuse the reader's ledger and citation logic. No duplicate accounting.

**Tests:** each level reconciles to the ledger; repeats and cycles are handled; no "paid for" wording without an earmark; the accessible list matches the visual tree.

## 4.5 Mechanism explainers

**Problem:** A reader who sees a pattern needs to know what it is and why groups commonly use it, without the platform accusing anyone.

**Build:**

- One short explainer per mechanism and pattern label: what it is, whether it is legal and what limits apply, how it appears in filings, and the common reasons organizations in general use it.
- Common reasons must come from cited published sources: FEC guidance, statutes, court rulings, or established research. Follow the research rules. Uncited reasons are not published.
- Explainers name no real organization, candidate or person. Examples use synthetic entities.
- Explainers are versioned content owned in one place, registered in UI governance, with a review record.
- Every pattern label, summary and tree marker links to its explainer.
- **First explainers:** super PACs and independent expenditures; committee-to-committee transfers; nonprofits not required to disclose donors; pass-through spending; earmarked versus pooled funds; what stated-focus codes mean.

**Tests:** no explainer renders without citations; the wording check passes; no explainer contains the name of a real entity in the database.

## 4.6 Race pages

**Problem:** The casual reader's question is "who is spending on my ballot, and where did the money come from?"

**Build:**

- One page per contest: office, state, district, cycle and candidates.
- Outside spending in the contest from FEC independent expenditures, using the publisher's support or oppose indicator and candidate identifier, by spender and by candidate.
- For each spender: its funding tree traced toward origins (4.4), with concentration, pattern labels and plain summaries.
- The contest result as a dated official event with the timing notice, once an outcome source exists.
- Ordered by a registered metric, defaulting to documented spending in the contest. No partisan grouping beyond the publisher's own party field.
- **Data:** FEC Schedule E and candidate and contest records are new record types from an existing publisher. Extend the FEC terms record to cover them at "prepared". Bounded samples only. Build first on synthetic contests.
- **Finding a race:** a state and district selector. Address lookup is deferred (Section 6).

**Tests:** support and oppose come only from the publisher field; totals reconcile to publisher control totals where they exist; page content does not change with the date relative to the election.

## 4.7 Public entry point

**Problem:** The homepage is built for researchers.

**Build:**

- The homepage opens on the public layer: find your race; recent large documented chains with plain summaries; pattern labels with counts; explainers.
- Ranking uses registered metrics shown to the reader, as today.
- The network explorer, ledgers and evidence pages stay one click from every public-layer statement, through a "Show the records" link.
- The demonstration banner and synthetic labelling are unchanged.

**Tests:** every public-layer number has a path to its evidence page; the homepage is populated with no campaign and no real data.

---

# 5. RULES ACROSS THE PUBLIC LAYER

- **No AI.** Addendum 2 §4.4 applies. Summaries, labels, comparisons and trees are deterministic and reproduce from the same edition.
- **No motive or cause.** No template, label, explainer or interface text states the motive or cause of a specific entity's activity.
- **Wording check.** Continuous integration fails if public-layer templates, labels, explainers or interface text contain a banned term. Start with: funneled, laundered, hidden, secret, "behind" (as in "the group behind"), front group, shadowy, "in order to", "to influence", bought, unrelated, suspicious. Keep the list in one registered file.
- **Neutral styling.** Focus markers and pattern labels use neutral appearance slots. No red, warning icons or alarm styling.
- **Consistency.** Every feature applies to every entity that meets its rule. No subject is hand-selected, featured or excluded. Ordering uses registered metrics only.
- **People.** The public layer shows people only under the existing people policy.
- **Elections.** Section 1.4.
- **Performance.** Each new route has a budget in the volume test.
- **Accessibility.** Existing targets apply. Every visual has an equivalent text form.
- **Shared views and exports** carry the crosswalk version, label versions, base-rate scope and data edition.

---

# 6. DEFERRED ITEMS, TRIGGERS AND FOUNDER DECISIONS

Add these rows to the roadmap's "Deferred items and triggers" table. Do not build them now.

| Item | Trigger | First step when triggered |
| --- | --- | --- |
| Proportional attribution through pooled intermediaries | When a reader view needs to attribute downstream spending to an origin | Founder decision, then a registered method labelled as an allocation |
| Ad topics on funding-tree leaves | When an ad-library source is proposed | Terms record at founder review, then a connector |
| Address-to-race lookup | Before public deployment of race pages | Official boundary source with a terms record; privacy review before handling any user address |
| Alerts on new filings | After public deployment | Founder decision and privacy review; no election-timed alerts (1.4) |
| Deterministic "context for this selection" panel | After 4.1 to 4.4 are verified | Proposal using only timing arithmetic, shared participants, quoted objectives and coverage gaps, with fixed caveats |
| "Copy as cited prompt" export | After the public API and export gate | Founder decision; exports the selected path with citations for use elsewhere; the platform runs no model |
| FollowTheMoney schema mapping for exports | When a second export format is planned | Verify the landscape entry, then a decision record comparing its statement model with assertion versions |
| Further focus-code systems (committees, ads) | When a publisher assigns such codes | Crosswalk extension with a version change |

Add these to "Founder decisions and when they are needed". None is needed now.

| Decision | Default in force until then | Decide-by trigger |
| --- | --- | --- |
| Pattern-label definitions and thresholds (4.3) | The provisional defaults | Before any public deployment |
| Focus crosswalk (4.2) | NTEE major groups, provisional | Before any public deployment |
| Banned-term list (5) | The list in Section 5 | Before any public deployment |
| Proportional attribution | Receipts-only | The deferred row above |

Add to the pre-launch gate: a lawyer has reviewed the explainer text, summary templates, pattern-label names and the focus comparison wording.

If your work would cross a trigger, stop before crossing it, report it and wait for founder approval.

---

# 7. REPORT

End with a report containing:

1. Whether Addenda 1 and 2 were present, and the state of the F2 experiment when you started.
2. The audit table from Section 2.
3. For each item 4.1 to 4.7: what was built, what completed work was revised, and the tests added.
4. Every provisional default you built to, with the path of its decision record and its decide-by trigger.
5. The full contents of `docs/founder-actions.md`, opening with "Nothing needed yet". State plainly whether any founder decision is needed now.
6. "Raised in advance": requirements, risks and decisions you can foresee that no instruction has covered, each with a proposed trigger and first step.
7. Confirmation that the plan, roadmap, spec, methodology, AGENTS.md and README were updated, with the sections changed.
8. The exact commands run and their results.
9. Anything not completed, with the reason.
10. Any trigger that has fired or is close.

Do not report a check as passing unless you ran it. Do not report an item as complete when only part of it exists.
