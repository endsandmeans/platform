"""Record release receipts for eligible facts introduced by this import transaction."""

def stamp_new_official_facts(connection):
    # Historic rows never receive a guessed first-publication date on replay.
    source_ids=[row[0] for row in connection.execute("""
        SELECT id FROM core.source_record WHERE dataset='public_record'
          AND xmin::text::bigint=(pg_current_xact_id()::text::bigint % 4294967296)""")]
    if not source_ids:
        return
    connection.execute("SET LOCAL ROLE em_local_samples_reader")
    facts=connection.execute("""SELECT DISTINCT source_id,fact_key FROM api.publication_fact
        WHERE source_id=ANY(%s::uuid[])""",(source_ids,)).fetchall()
    connection.execute("RESET ROLE")
    released_at=connection.execute("SELECT clock_timestamp()").fetchone()[0]
    with connection.cursor() as cursor:
        cursor.executemany("""INSERT INTO core.fact_release(dataset,source_id,fact_key,first_published_at)
            VALUES ('public_record',%s,%s,%s) ON CONFLICT DO NOTHING""",
            [(source,fact,released_at) for source,fact in facts])
