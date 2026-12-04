# Network export v1

This download is available for local synthetic demonstrations only. The public-record server returns HTTP 404 before querying a network. Real public API and bulk export access require legal review and the pre-launch gate.

Open a network, set its filters and branches, then choose **Download eligible network records and citations (JSON)**. The file contains the eligible part of the bounded table, including rows beyond the drawing’s sixteen-edge limit. It excludes people, edges touching them, and branches that lose their connection to the focus after those edges are removed. The reader grants and publication views govern the download.

`GET /api/v1/network?focus=<entity-uuid>` accepts the same depth, category, geography, geographic role, date, branch and path parameters as the explorer. The endpoint returns a JSON attachment with schema version 1. An invalid, person or unpublished focus returns HTTP 404. Unrecognized filter values return HTTP 400 and are never echoed into the file. Responses specify private, no-store caching. There is no cross-reader dataset switch.

| Field | Meaning |
| --- | --- |
| `data_version` | Reader-scoped release identifier from the same database snapshot as the exported sources, relationships and citations. |
| `methodology_version` | Active methodology version used to identify the release. |
| `dataset` | `synthetic` for the local demonstration login. |
| `view` | Focus ID, effective depth, active filters, admitted branches, partial-coverage label, limits and ordered assertion IDs for the selected path. |
| `methodology` | Version, link, bounded traversal and path rules, and registered orderings with their definition links. |
| `nodes` | Published entity IDs, names and types. An absent direct source is labeled unverified. |
| `relationships` | Current assertion IDs, stable claim keys, revisions, endpoints, statement, evidence class, challenge status, attribution, dates, limitations and cited source locators. Amounts are decimal strings in the reported currency. An undisclosed amount is null. |
| `sources` | Referenced version IDs, publisher, document identifier, dates, checksum, extraction, transformation, reuse conditions and permitted original link. |

The database rechecks all selected IDs in one statement before serializing them. It returns reviewed metadata only. Original source payloads, restricted documents and credentials are outside the download schema. Each original source keeps its own reuse conditions. A missing path indicates the limits of this view.
