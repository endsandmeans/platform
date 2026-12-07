"""Compile the bounded organization record page and its signed transfer totals."""
from collections import defaultdict
from gzip import compress
import json


PROFILE_RECORDS = """
WITH edges AS MATERIALIZED (
    SELECT id,subject,object,src,dst,src_source_id,src_classification,src_attribute_id,
        dst_source_id,dst_classification,dst_attribute_id,predicate,source_id,assertion_id,
        classification,challenged,amount,currency,filter_start_period
    FROM api.edge_record WHERE dataset='synthetic'
), totals AS (
    SELECT subject.id,subject.direction,e.currency,bool_or(u.id IS NOT NULL) unreconciled,
        sum(e.amount::numeric)::text entity_total,count(*)::text entity_count,
        count(*) FILTER(WHERE e.amount IS NULL)::text entity_unknown,min(e.source_id::text) source_id
    FROM edges e CROSS JOIN LATERAL (
        SELECT e.subject id,CASE WHEN e.subject=e.object THEN 'self' ELSE 'outgoing' END direction
        UNION ALL SELECT e.object,'incoming' WHERE e.subject<>e.object
    ) subject LEFT JOIN api.unreconciled_assertion u ON u.id=e.id
    WHERE e.currency IS NOT NULL GROUP BY subject.id,subject.direction,e.currency
), diagrams AS (
    SELECT t.assertion_id,t.category,
        line.value->>(terms.policy->'diagram_fields'->>'label') category_label,
        line.value->>(terms.policy->'diagram_fields'->>'purpose') quoted_purpose,
        CASE WHEN line.value->>(terms.policy->'diagram_fields'->>'indicator') IN ('support','oppose')
            THEN line.value->>(terms.policy->'diagram_fields'->>'indicator') END indicator,
        CASE WHEN s.source_kind='primary'
            THEN coalesce(line.value->>(terms.policy->'diagram_fields'->>'payer_status')='not_disclosed',false) END undisclosed_payer
    FROM edges e JOIN core.transfer t ON t.dataset='synthetic' AND t.assertion_id=e.id
    JOIN core.source_record s ON s.dataset=t.dataset AND s.id=e.source_id
    JOIN core.admitted_terms terms USING(terms_key)
    CROSS JOIN LATERAL (SELECT CASE WHEN s.source_kind='primary'
        THEN s.original->(terms.policy->'diagram_fields'->>'lines')->t.transaction_key END AS value) line
    WHERE e.currency IS NOT NULL
)
SELECT 'edge' kind,e.id,to_jsonb(e) payload FROM edges e
UNION ALL SELECT 'total',t.id,to_jsonb(t)-'id' FROM totals t
UNION ALL SELECT 'diagram',d.assertion_id,to_jsonb(d) FROM diagrams d
ORDER BY kind,id,payload
"""


def pack_profile_record(record):
    return compress(json.dumps(record, separators=(",", ":")).encode(), compresslevel=3, mtime=0)


def compile_profile_records(pg, index, organizations, safe_assertions):
    can_read, = pg.execute("SELECT pg_has_role(session_user,'em_funding_lookup','SET')").fetchone()
    if not can_read:
        return
    selected = {record for record, in index.execute("""
        WITH ranked AS (
            SELECT e.record,row_number() OVER(PARTITION BY m.org ORDER BY e.record) position
            FROM member m JOIN entry e ON e.id=m.entry WHERE e.kind='assertion/'||e.record
        ) SELECT DISTINCT record FROM ranked WHERE position<=50
    """)}
    remaining = safe_assertions.copy()
    complete = True
    index.execute("SAVEPOINT profile_records")
    with pg.transaction():
        work_mem, = pg.execute("SHOW work_mem").fetchone()
        pg.execute("SET LOCAL ROLE em_funding_lookup; SET LOCAL work_mem='128MB'")
        periods = {str(source): period for source, period in pg.execute("""
            SELECT id,coalesce(publication_period,filing_period) FROM api.source
            WHERE dataset='synthetic' AND export_allowed
        """)}
        support = defaultdict(list)
        with pg.cursor(name="profile_record_support") as cursor:
            cursor.itersize = 4096
            cursor.execute("""SELECT DISTINCT assertion_id,source_id FROM core.citation
                WHERE dataset='synthetic' AND stance='supports' ORDER BY assertion_id,source_id""")
            for assertion, source in cursor:
                assertion, source = str(assertion), str(source)
                if assertion in selected and source in periods:
                    support[assertion].append({"source_id": source, "period": periods[source]})
        with pg.cursor(name="profile_records") as cursor:
            cursor.itersize = 4096
            cursor.execute(PROFILE_RECORDS)
            for kind, key, record in cursor:
                key = str(key)
                if kind == "edge":
                    if key not in remaining:
                        complete = False
                        break
                    remaining.remove(key)
                    if key in selected:
                        source = record["source_id"]
                        record["clocks"] = [{"source_id": source, "period": periods[source]}] + support.get(key, [])
                        index.execute("INSERT INTO profile_relationship_edge VALUES (?,?)", (key, pack_profile_record(record)))
                elif kind == "diagram" and key in selected:
                    index.execute("INSERT INTO profile_relationship_diagram VALUES (?,?)", (key, pack_profile_record(record)))
                elif kind == "total" and key in organizations:
                    index.execute("INSERT INTO profile_relationship_total VALUES (?,?,?,?)",
                                  (key, record["currency"], record["direction"], pack_profile_record(record)))
        pg.execute("SET LOCAL ROLE em_demo_reader")
        pg.execute("SELECT set_config('work_mem',%s,true)", (work_mem,))
    if complete and not remaining:
        index.execute("INSERT INTO profile_relationship_coverage VALUES (1)")
    else:
        index.execute("ROLLBACK TO profile_records")
    index.execute("RELEASE profile_records")
