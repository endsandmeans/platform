"""Compare a reader's warning, accounting views and download after a failed control."""
import json
from urllib.request import urlopen

from scripts.db import writer
from tests.http_flow import Page
from tests.test_data import uid


def check_reconciliation(base, database):
    def page(path):
        return Page(base + path, True)

    before = page("/?view=research").data_versions
    claim = uid(202)
    def assess(delta):
        with writer(database) as connection:
            connection.execute("""
                INSERT INTO core.import_run(dataset,source,period,jurisdiction,archive_sha256,sample_rule,eligible_count,selected_count,terms_key)
                VALUES('synthetic','fixture-ledger','2025','Fictional register',repeat('d',64),'one cited transfer',1,1,'synthetic')
                ON CONFLICT DO NOTHING
            """)
            connection.execute("""
                SELECT core.store_import_assessment('synthetic','fixture-ledger',repeat('d',64),'one cited transfer',
                  'fixture-control-v1',jsonb_build_array(core.import_comparison('itemized_amount','fixture line','USD',
                  t.amount+%s,t.amount)),ARRAY[t.assertion_id]) FROM core.transfer t
                WHERE dataset='synthetic' AND assertion_id=%s
            """, (delta, claim))

    assess(1)
    home = page("/?view=research")
    failed = home.data_versions
    assert failed != before and "Unreconciled totals" in home.text
    register = page(home.controls["review-import-checks"][0])
    assert "Unreconciled import" in register.text and "Selected itemized amounts unreconciled" in register.text
    for path in ("/entity/"+uid(1), "/campaign/"+uid(5), "/network?focus="+uid(2)):
        assert "Unreconciled totals" in page(path).text, path
    ledger = page("/methodology?metric=entity_total&direction=incoming&currency=USD&entity="+uid(2))
    assert "· Unreconciled" in ledger.text
    with urlopen(base+"/api/v1/network?focus="+uid(2), timeout=15) as response:
        evidence = json.load(response)
    assert {r["id"] for r in evidence["relationships"] if r["unreconciled"]} == {claim}
    assert "fixture line" not in json.dumps(evidence)
    assess(0)
    restored = page("/entity/"+uid(1))
    assert restored.data_versions != failed and "Unreconciled totals" not in restored.text
    assert "review-import-checks" not in restored.controls
    print("Publisher mismatch, scoped total warnings, ledger, export and corrected release HTTP paths passed")
