from itertools import groupby
import sys

from psycopg.errors import ConfigurationLimitExceeded

from scripts.profile_records_index import pack_profile_record


def compile_profile_receipt_traces(pg, index, organizations, safe_assertions, permitted_sources):
    classes = pg.execute("""
        SELECT id,min(org_class),count(*) FROM api.organization_class GROUP BY id ORDER BY id
    """).fetchall()
    # The bulk trace ranks joined rows. Use the scoped reader if a redirect
    # leaves two current classes for an organization in the same edition.
    if any(count != 1 for _, _, count in classes):
        return
    targets = [str(id) for id, kind, _ in classes if kind == "committee" and str(id) in organizations]
    if not targets:
        return
    remaining = set(targets)
    insert = "INSERT INTO profile_receipt_trace VALUES (?,?)"
    try:
        with pg.transaction():
            work_mem, = pg.execute("SHOW work_mem").fetchone()
            pg.execute("SET LOCAL work_mem='128MB'")
            with pg.cursor(name="profile_receipt_traces") as cursor:
                cursor.itersize = 256
                cursor.execute("""
                    SELECT t.root,to_jsonb(t) FROM (
                        SELECT root,step,payee,recipient_name,payer,payer_name,currency,
                            share::text AS share,terminal,visited,evidence
                        FROM api.committee_receipt_trace(%s::uuid[],NULL,NULL,NULL,NULL,NULL)
                    ) t
                """, (targets,))
                for root, group in groupby(cursor, key=lambda row: str(row[0])):
                    remaining.remove(root)
                    trace = [record for _, record in group]
                    if all(pointer["assertion_id"] in safe_assertions and pointer["source_id"] in permitted_sources
                           for record in trace for pointer in record["evidence"]):
                        index.execute(insert, (root, pack_profile_record(trace)))
            pg.execute("SELECT set_config('work_mem',%s,true)", (work_mem,))
    except ConfigurationLimitExceeded as error:
        print(f"Skipping compiled receipt traces after PostgreSQL reported {error.diag.message_primary}",
              file=sys.stderr, flush=True)
        index.execute("DELETE FROM profile_receipt_trace")
        return
    empty = pack_profile_record([])
    index.executemany(insert, ((root, empty) for root in sorted(remaining)))
