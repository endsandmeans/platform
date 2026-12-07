"""Verify the synthetic register, exact positions, control and withdrawal path."""
import json
import sqlite3
from unittest.mock import patch
from scripts.build_watch import build, directory
from scripts.db import psql, writer
from tests.http_flow import Page
from tests.test_data import uid
from tests.test_suppression import decision


def check_contest(base, db):
    contest = uid(18301)
    url = base + "/races?contest=" + contest
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false",db)
    build(db)
    folder=directory(db)
    receipt=json.loads((folder/"current.json").read_text())
    index=folder/"-".join(receipt[k] for k in ("instance","edition","revision"))/"records.sqlite"
    with sqlite3.connect(index) as compiled:
        assert compiled.execute("SELECT 1 FROM contest_page WHERE id=?",(contest,)).fetchone()==(1,)
    page = Page(url, True)
    for text in ("Candidate A", "Party A", "Candidate B", "Party B", "Committee A",
                 "66.55 USD", "51.35 USD", "Matches the publisher control", "Certified elected"):
        assert text in page.text, text
    other = Page(base+"/races?contest="+uid(18302), True)
    assert "Candidate C" in other.text and "No documented spending lines" in other.text
    filing_link = next(href for href in page.links if "/source/" + uid(19004) in href)
    filing = Page(base + filing_link, True)
    assert "Expenditure Filing 1" in filing.text and "EX-01" in filing.text
    # A no-op core write invalidates the compiler snapshot without changing
    # the edition. Check the actual live and indexed presentations for parity.
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false",db)
    live = Page(url,True)
    assert live.text==page.text and live.controls==page.controls
    with writer(db) as c:
        c.execute("SET LOCAL ROLE em_demo_reader")
        spenders = [row[0] for row in c.execute("SELECT DISTINCT spender FROM api.contest_expenditure WHERE contest_id=%s", (contest,))]
        expected_trace = c.execute("SELECT * FROM api.contest_receipt_trace(%s)", (spenders,)).fetchall()
        assert expected_trace
        assert c.execute("SELECT * FROM api.contest_live_receipt_trace(%s)", (spenders,)).fetchall() == expected_trace
        assert c.execute("SELECT api.contest_mechanisms_possible(%s)", (spenders,)).fetchone() == (True,)
        assert c.execute("SELECT api.contest_mechanisms_possible(ARRAY[]::uuid[])").fetchone() == (False,)
        assert c.execute("SELECT line_id,candidate_id,indicator FROM api.contest_expenditure WHERE contest_id=%s ORDER BY line_id",(contest,)).fetchall() == [
            ("EX-01","SYN-A","support"),("EX-02","SYN-B","oppose"),("EX-03","SYN-A","oppose")]
        c.execute("RESET ROLE")
        c.execute("SET LOCAL ROLE em_reader")
        assert not c.execute("SELECT 1 FROM api.contest_filing LIMIT 1").fetchall()
        assert not c.execute("SELECT * FROM api.contest_live_receipt_trace(%s)", (spenders,)).fetchall()
    # Inject the reader's cancellation into one live query at a time.
    for procedure, heading, trace_available in (
        ("api.contest_live_receipt_trace(uuid[])", "Sources of committee receipts", False),
        ("api.public_mixed_pattern_summary(uuid[],text,text,integer,numeric,integer,integer,numeric,numeric,integer,boolean)",
         "Documented mechanisms", True),
    ):
        with writer(db) as c:
            original, = c.execute("SELECT pg_get_functiondef(%s::regprocedure)", (procedure,)).fetchone()
        header, delimiter, _ = original.partition("AS $function$")
        assert delimiter
        psql(header.replace("LANGUAGE sql", "LANGUAGE plpgsql") + delimiter +
             "\nBEGIN RAISE SQLSTATE '57014'; END;\n$function$;", db)
        try:
            partial = Page(url, True)
            assert partial.data_versions == live.data_versions
            assert "66.55 USD" in partial.text and "EX-01" in partial.text and filing_link in partial.links
            assert heading + " · Calculation unavailable" in partial.text
            assert ("CommitteeReceiptTrace" in partial.components) == trace_available
            assert bool(partial.controls.get("open-mechanism-explainer")) != trace_available
        finally:
            psql(original, db)
    # A matching display name in a different contest cannot supply a candidate
    # key. An unrecognized position never turns into support or opposition.
    with writer(db) as c:
        c.execute("""
            INSERT INTO core.source_record(dataset,publisher,source_key,version,original_url,retrieved_at,
                published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
            SELECT dataset,publisher,source_key,version+1,original_url,retrieved_at,published_on,filed_on,
                terms_key,record_cleared,source_kind,original||jsonb_build_object('candidate_name','Candidate B'),
                extraction,transformation
            FROM core.source_record WHERE id=%s
        """, (uid(19003),))
        c.execute("""
            INSERT INTO core.source_record(dataset,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,
                terms_key,record_cleared,source_kind,original,extraction,transformation)
            SELECT dataset,publisher,'test-contest-'||test.line_id,1,original_url,retrieved_at,published_on,filed_on,
                terms_key,record_cleared,source_kind,original||jsonb_build_object('line_id',test.line_id,
                    'candidate_id',test.candidate,'support_oppose',test.position),extraction,transformation
            FROM core.source_record, (VALUES ('TEST-U','SYN-A','X'),('TEST-C','SYN-C','S')) test(line_id,candidate,position)
            WHERE id=%s
        """,(uid(19004),))
        c.execute("SET LOCAL ROLE em_demo_reader")
        assert c.execute("""SELECT candidate_id FROM api.contest_filing
            WHERE candidate_name='Candidate B' ORDER BY candidate_id""").fetchall() == [("SYN-B",),("SYN-C",)]
        assert c.execute("SELECT line_id,indicator FROM api.contest_expenditure WHERE line_id LIKE 'TEST-%%' ORDER BY line_id").fetchall()==[("TEST-U",None)]
        c.rollback()
    psql(decision("source",uid(19004)),db)
    try:
        changed = Page(url,True)
        assert "EX-01" not in changed.text and "25.30 USD" in changed.text and "Does not reconcile" in changed.text
        assert "Matches the publisher control" not in changed.text
    finally:
        psql(decision("source",uid(19004),"release"),db)

    # The fictional appointment is the demo's sole locally visible filing
    # without distribution rights. Withdraw it to exercise a complete edition.
    appointment = uid(0x72)
    psql(decision("source", appointment), db)
    try:
        with patch("scripts.contest_index.mechanism_rows",
                   side_effect=AssertionError("Complete edition must reuse indexed race labels")):
            build(db)
        receipt = json.loads((folder / "current.json").read_text())
        index = folder / "-".join(receipt[key] for key in ("instance", "edition", "revision")) / "records.sqlite"
        with sqlite3.connect(index) as compiled:
            assert compiled.execute("SELECT 1 FROM public_entry").fetchone() == (1,)
            contents, = compiled.execute("SELECT page FROM contest_page WHERE id=?", (contest,)).fetchone()
            assert json.loads(contents)["labels"]
        indexed = Page(url, True)
        psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false", db)
        current = Page(url, True)
        assert current.text == indexed.text and current.controls == indexed.controls
    finally:
        psql(decision("source", appointment, "release"), db)
