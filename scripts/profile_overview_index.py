"""Compile the filed fields used by the synthetic organization overview."""
from collections import defaultdict

from scripts.profile_records_index import pack_profile_record


OVERVIEWS = """
WITH organizations AS MATERIALIZED (
    SELECT * FROM api.entity WHERE dataset='synthetic' AND kind='organization'
), attributes AS (
    SELECT a.entity_id,
        jsonb_agg(to_jsonb(a) ORDER BY a.attribute,a.series,a.is_current DESC,a.revision DESC) entries,
        count(*)<>count(DISTINCT (a.attribute,a.series,a.is_current,a.revision)) ambiguous
    FROM (
        SELECT id AS attribute_id,entity_id,attribute,coalesce(institution_name,series) AS series,
            revision,value,statement,source_id,locator,classification,is_current
        FROM api.entity_attribute WHERE dataset='synthetic'
    ) a JOIN organizations e ON e.id=a.entity_id GROUP BY a.entity_id
), current_events AS (
    SELECT DISTINCT o.entity_id,o.source_id,o.ordinal::text,o.locator,o.event_period,
        api.period_start(o.event_period) AS sort_start,o.event_type,
        api.entry_statement('official_event',jsonb_build_object('description',o.description)) AS statement,o.publisher
    FROM api.recorded_outcome o JOIN organizations e ON e.id=o.entity_id
    WHERE o.dataset='synthetic' AND o.is_current
), events AS (
    SELECT e.entity_id,jsonb_agg(to_jsonb(e)-'entity_id' ORDER BY e.sort_start DESC,e.source_id,e.ordinal) entries
    FROM current_events e GROUP BY e.entity_id
), identifiers AS (
    SELECT i.entity_id,jsonb_agg(jsonb_build_object('namespace',i.namespace,'identifier',i.identifier,'source_id',i.source_id)
        ORDER BY i.namespace,i.identifier) entries
    FROM api.entity_identifier i JOIN organizations e ON e.id=i.entity_id
    WHERE i.dataset='synthetic' GROUP BY i.entity_id
)
SELECT e.id,
    to_jsonb(e)||jsonb_build_object('source_id',e.name_source_id,'classification',e.name_classification,
        'attribute_id',e.name_attribute_id,'type_evidence',jsonb_build_object('source_id',e.type_source_id,
            'attribute_id',e.type_attribute_id,'classification',e.type_classification)) identity,
    coalesce(a.entries,'[]'::jsonb) attributes,coalesce(o.entries,'[]'::jsonb) events,
    coalesce(i.entries,'[]'::jsonb) identifiers
FROM organizations e LEFT JOIN attributes a ON a.entity_id=e.id LEFT JOIN events o ON o.entity_id=e.id
LEFT JOIN identifiers i ON i.entity_id=e.id
-- The reader's attribute order can tie after an entity merge aliases two series.
WHERE NOT coalesce(a.ambiguous,false)
ORDER BY e.id
"""


def compile_profile_overviews(pg, index, organizations, memberships):
    attached = defaultdict(list)
    for organization, source in memberships:
        attached[organization].append(source)
    with pg.cursor(name="profile_overviews") as cursor:
        cursor.itersize = 4096
        cursor.execute(OVERVIEWS)
        index.executemany("INSERT INTO profile_organization_overview VALUES (?,?)", (
            (str(organization), pack_profile_record(dict(
                identity=identity, attributes=attributes, events=events, identifiers=identifiers,
                attachedSourceIds=attached.get(str(organization), []),
            )))
            for organization, identity, attributes, events, identifiers in cursor if str(organization) in organizations
        ))
