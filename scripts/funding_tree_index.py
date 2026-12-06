"""Index complete public tree levels and filing clocks in the existing synthetic edition."""
import json
from uuid import UUID


def compile_filing_clocks(pg, index, permitted):
    index.executescript("""
        CREATE TABLE clock_source(source TEXT PRIMARY KEY) WITHOUT ROWID;
        CREATE TABLE filing_fact(source TEXT, fact_key TEXT, locator TEXT, filed TEXT, period TEXT, released TEXT);
    """)
    complete = permitted.copy()
    with pg.cursor(name="edition_fact_clocks") as facts:
        facts.itersize = 4096
        facts.execute("""SELECT source_id,fact_key,locator,publisher_filed_at,filing_period,first_published_at
            FROM api.fact_clock WHERE dataset='synthetic' ORDER BY source_id,locator,fact_key""")
        for source, key, locator, filed, period, released in facts:
            source = str(source)
            if source not in complete:
                continue
            if not index.execute("SELECT 1 FROM entry WHERE source=? AND kind=? AND locator=? LIMIT 1",
                                 (source, key, locator)).fetchone():
                complete.remove(source)
                continue
            index.execute("INSERT INTO filing_fact VALUES (?,?,?,?,?,?)",
                          (source, key, locator, filed.isoformat() if filed else None, period,
                           released.isoformat() if released else None))
    index.executemany("INSERT INTO clock_source VALUES (?)", ((source,) for source in sorted(complete)))
    index.execute("DELETE FROM filing_fact WHERE source NOT IN (SELECT source FROM clock_source)")
    index.execute("CREATE INDEX filing_fact_source ON filing_fact(source,fact_key)")

    # A filing clock carries the exact primary locator. Other evidence stances
    # can cite different fields on the same filing and require the live query.
    index.execute("CREATE TABLE basis_only_source(source TEXT PRIMARY KEY) WITHOUT ROWID")
    index.execute("INSERT INTO basis_only_source SELECT source FROM clock_source ORDER BY source")
    for source, in pg.execute("SELECT DISTINCT source_id FROM api.evidence WHERE stance<>'basis'"):
        index.execute("DELETE FROM basis_only_source WHERE source=?", (str(source),))


def compile_filter_options(pg, index):
    index.execute("CREATE TABLE filter_options(payload TEXT NOT NULL)")
    options = pg.execute("SELECT * FROM api.research_filter_option ORDER BY key,label,value")
    fields = [column.name for column in options.description]
    rows = [dict(zip(fields, values)) for values in options]
    # Only category labels have a direct witness in the admitted feed entries.
    # Selections with geographic options stay on the full reference reader.
    categories = {row[0] for row in index.execute("SELECT DISTINCT category FROM entry WHERE category IS NOT NULL")}
    if all(option["key"] == "category" and option["value"] in categories for option in rows):
        index.execute("INSERT INTO filter_options VALUES (?)", (json.dumps(rows, separators=(',', ':')),))


def compile_funding_tree(pg, index, eligible, permitted, assertions, entities, small_share):
    index.executescript("""
        CREATE TABLE tree_coverage(complete INTEGER NOT NULL);
        CREATE TABLE tree_line(claim TEXT PRIMARY KEY,payer TEXT,hidden_payee TEXT,payload TEXT NOT NULL) WITHOUT ROWID;
    """)
    if not eligible:
        return
    # Every receipt contributing to a share must be eligible for this edition.
    for source, line in pg.execute("""SELECT item.source_id,item.line FROM api.contributor_receipts r
            CROSS JOIN LATERAL jsonb_to_recordset(r.records) item(source_id uuid,line integer)"""):
        if not index.execute("SELECT 1 FROM entry WHERE source=? AND kind=? LIMIT 1",
                             (str(source), "participant/" + str(line))).fetchone():
            return
    with pg.cursor(name="edition_funding_tree") as lines:
        lines.itersize = 4096
        lines.execute("""SELECT * FROM api.funding_tree_rows(NULL,NULL,NULL,NULL,NULL,NULL,
                     true,NULL,%s,NULL,true)""", (small_share,))
        fields = [column.name for column in lines.description]
        for values in lines:
            row = dict(zip(fields, (str(value) if isinstance(value, UUID) else value for value in values)))
            if (row['assertion_id'] not in assertions or row['source_id'] not in permitted
                    or row['name_source_id'] not in permitted or row['payee'] not in entities
                    or (row['payer'] is not None and row['payer'] not in entities)):
                index.execute("DELETE FROM tree_line")
                return
            index.execute("INSERT INTO tree_line VALUES (?,?,?,?)",
                          (row['assertion_id'], row['payer'], row['payee'] if row['undisclosed'] else None,
                           json.dumps(row, separators=(',', ':'))))
    index.execute("CREATE INDEX tree_spending ON tree_line(payer,claim)")
    index.execute("CREATE INDEX tree_undisclosed ON tree_line(hidden_payee,claim) WHERE hidden_payee IS NOT NULL")
    index.execute("INSERT INTO tree_coverage VALUES (1)")
