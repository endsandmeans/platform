# Network export v1

This download is available for local synthetic demonstrations only. The public-record server returns HTTP 404 before querying a network. Real public API and bulk export access require legal review and the pre-launch gate.

Open a network, set its filters and branches, then choose **Download eligible network records and citations (JSON)**. The file contains the eligible part of the bounded table, including rows beyond the drawing’s sixteen-edge limit. It excludes people, edges touching them, and branches that lose their connection to the focus after those edges are removed. The reader grants and publication views govern the download.

`GET /api/v1/network?focus=<entity-uuid>` accepts the same depth, category, geography, geographic role, date, branch and path parameters as the explorer. The endpoint returns a JSON attachment with schema version 1. An invalid, person or unpublished focus returns HTTP 404. Unrecognized filter values return HTTP 400 and are never echoed into the file. Responses specify private, no-store caching. There is no cross-reader dataset switch.

| Field | Meaning |
| --- | --- |
| `data_version` | Reader-scoped release identifier from the same database snapshot as the exported sources, relationships and citations. |
| `methodology_version` | Active methodology version used to identify the release. |
| `dataset` | `synthetic` for the local demonstration login. |
| `view` | Focus ID, initial depth, filters, admitted branches, path assertion IDs, period, comparison day and release-pinned address. The evidence basis is `documented` or `all`. A ranked view includes its registered anchor ordering. Unranked views return a null ordering. |
| `methodology` | Version, link, bounded traversal and path rules, and registered orderings with their definition links. |
| `nodes` | Published entity IDs, names and types. An absent direct source is labeled unverified. |
| `relationships` | Current assertion IDs, stable claim keys, revisions, endpoints, statement, evidence class, challenge status, attribution, dates, limitations and cited source locators. Amounts are decimal strings in the reported currency. An undisclosed amount is null. |
| `sources` | Referenced version IDs, publisher, document identifier, dates, checksum, extraction, transformation, reuse conditions and permitted original link. |

Filter admission and traversal share one database snapshot, even on a direct request without an edition in its address. A second snapshot rechecks all selected IDs and their release before serialization. A changed release returns HTTP 409. The response’s `Content-Location` and `view.href` preserve the permitted evidence filter, ranking and branch scope. It returns reviewed metadata only. Original source payloads, restricted documents and credentials are outside the download schema. Each original source keeps its own reuse conditions. A missing path indicates the limits of this view.
