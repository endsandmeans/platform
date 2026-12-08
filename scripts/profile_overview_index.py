"""Compile the filed fields used by the synthetic organization overview."""
from collections import defaultdict
import sys

from psycopg.errors import ConfigurationLimitExceeded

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


BENEFICIARIES = """
WITH entries AS MATERIALIZED (
    SELECT b.source_id,b.ordinal::text,b.locator,
        api.entry_statement('beneficiary',jsonb_build_object('quotation',b.statement)) AS statement,
        b.predicate,b.publisher,b.source_kind,b.classification,b.beneficiary_id,b.from_id
    FROM api.beneficiary_statement b
    WHERE b.dataset='synthetic' AND b.is_current
), filing_dates AS MATERIALIZED (
    SELECT id,coalesce(publication_period,filing_period) AS period
    FROM api.source WHERE id=ANY(ARRAY(SELECT DISTINCT source_id FROM entries))
)
SELECT e.owner,b.beneficiary_id,b.from_id,
    to_jsonb(b)-'beneficiary_id'-'from_id'||jsonb_build_object('period',d.period)
FROM entries b JOIN filing_dates d ON d.id=b.source_id
CROSS JOIN LATERAL (
    SELECT b.beneficiary_id AS owner UNION ALL SELECT b.from_id WHERE b.from_id<>b.beneficiary_id
) e
ORDER BY e.owner,b.source_id,b.ordinal
"""


def compile_profile_beneficiaries(pg, organizations, permitted_sources, safe_entities):
    profiles = {}
    try:
        with pg.transaction(), pg.cursor(name="profile_beneficiary_inputs") as cursor:
            cursor.itersize = 4096
            cursor.execute(BENEFICIARIES)
            for owner, beneficiary, origin, statement in cursor:
                owner = str(owner)
                if owner not in organizations:
                    continue
                if (
                    statement["source_id"] not in permitted_sources
                    or str(beneficiary) not in safe_entities
                    or str(origin) not in safe_entities
                ):
                    # The profile needs the complete live result whenever one entry is restricted.
                    profiles[owner] = None
                elif (statements := profiles.setdefault(owner, [])) is not None:
                    statements.append(statement)
    except ConfigurationLimitExceeded as error:
        print(f"Skipping compiled beneficiary statements after PostgreSQL reported {error.diag.message_primary}",
              file=sys.stderr, flush=True)
        return None
    return profiles


def compile_profile_overviews(pg, index, organizations, memberships, permitted_sources, safe_entities):
    attached = defaultdict(list)
    for organization, source in memberships:
        attached[organization].append(source)
    beneficiaries = compile_profile_beneficiaries(pg, organizations, permitted_sources, safe_entities)
    with pg.cursor(name="profile_overviews") as cursor:
        cursor.itersize = 4096
        cursor.execute(OVERVIEWS)
        index.executemany("INSERT INTO profile_organization_overview VALUES (?,?)", (
            (str(organization), pack_profile_record(dict(
                identity=identity, attributes=attributes, events=events, identifiers=identifiers,
                attachedSourceIds=attached.get(str(organization), []),
                beneficiaries=beneficiaries.get(str(organization), []) if beneficiaries is not None else None,
            )))
            for organization, identity, attributes, events, identifiers in cursor if str(organization) in organizations
        ))
