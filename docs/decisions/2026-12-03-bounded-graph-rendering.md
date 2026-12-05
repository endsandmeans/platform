# Retain Graphviz for bounded research views

Superseded for rendering by the [dependency license decision](2026-12-04-graph-renderer-license.md). The interaction contract below still applies.

Accepted for the PR #1 discovery slice. Section 13 proposes Cytoscape.js. The current server-rendered graph already provides identity-addressed node and edge links, a bounded reader query, a parallel relationship table and a maintained pan/zoom viewport. Retain that renderer behind RelationshipGraph. A person can open a network, choose a depth, select a relationship and follow its source without initializing a client-side graph model.

| Section 13 interaction | Owner and implementation path |
| --- | --- |
| Node and edge selection with evidence panel | The network SVG opens a registered panel through a shareable GET URL. A native selector provides the same action for the full tabular view. The panel uses the entity and claim queries, current reader and citation primitives. Table and profile graph links still open full records. Closing the panel returns focus to the selector. |
| Expand or collapse a branch | The URL stores up to four explicit parent paths and page counts. The server admits each root through the baseline or a previously admitted parent. Collapse removes that path and its descendants, then rebuilds the union of the surviving branches. |
| Load additional connected entities | Each branch fetches a deterministic prefix ordered by relationship ID, increasing eight records at a time to 24. The current reader and filters apply to every request. The table deduplicates by assertion identity. |
| Find and highlight paths | Server-side breadth-first traversal searches up to three steps within the filtered table. It returns one shortest directed path, breaking ties by assertion ID. The graph prioritizes those edges within its sixteen-edge budget and applies a named appearance slot. An ordered list preserves source markers, original currencies and evidence links. |
| Bound progressive loading | The current traversal admits up to eight neighbors per step, three degrees, fifty table rows and sixteen network drawing edges. Branch requests also enforce a global fifty-edge and three-degree budget across roots. At the cap, offer a page or narrower view and disclose omissions. |

Re-layout may move nodes between expansions. Keep the focused record anchored by identity, preserve the viewport, and announce additions. Clustering remains section 13 work. The network view offers a versioned JSON export of its filtered table and source references. Verify stable focus, retained shared branches, a disclosed truncation boundary and evidence-linked highlighted paths before shipping them. Revisit the renderer if measured re-layout latency or loss of spatial stability prevents those interactions within the bounded view. The query, evidence and route contracts survive a renderer change.

[Addendum 4 §4.2](../addenda/004-explorer-and-disclosure.md) limits additional branch expansion to the second order from the anchor. The initial graph and directed trace retain the three-step limit.
