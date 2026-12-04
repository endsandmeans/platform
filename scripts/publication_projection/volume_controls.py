"""Independent checks against every generated filing line, through the v1 reader."""

from decimal import Decimal
from hashlib import md5
from pathlib import Path
import time
from urllib.parse import urlsplit
from uuid import UUID

from psycopg.errors import QueryCanceled

from scripts.db import writer
from tests.http_flow import Page
from tests.test_suppression import decision
from .prototype import refresh, storage


def verify_reader_links(base):
    # Generated transfer 42 is the second line of filing 5 and equals USD 0.43.
    def fixture_id(key):
        return UUID(md5(key.encode(), usedforsecurity=False).hexdigest())

    claim = Page(f"{base}/evidence/{fixture_id('volume-claim-42')}", True)
    expected_source = f"/source/{fixture_id('volume-filing-5')}"
    source_link = next(link for link in claim.links if urlsplit(link).path == expected_source)
    if "lines[1]" not in claim.text or "0.43" not in claim.text or "USD" not in claim.text:
        raise AssertionError("Filing line or cited amount missing from the evidence page")
    source = Page(base + source_link, True)
    if "filing-5" not in source.text or "Volume fixture register" not in source.text:
        raise AssertionError("Evidence link did not reopen the cited source")
    print("HTTP evidence showed USD 0.43 at lines[1] and opened filing-5", flush=True)


def verify(db, *, withdrawn):
    # Fixture filing 1 covers lines 1..10. Source UUIDs, locators, endpoints
    # and amounts are independently regenerated from the published fixture rule.
    first = 11 if withdrawn else 1
    with writer(db) as conn:
        conn.execute("SET LOCAL ROLE em_demo_reader")
        conn.execute("SET LOCAL work_mem='96MB'")
        count, incorrect = conn.execute(
            (Path(__file__).parent / "volume_controls.sql").read_text(), (first,)
        ).fetchone()
        currency, total = conn.execute("SELECT currency,sum(amount) FROM api.transfer GROUP BY currency").fetchone()
    cents = sum(1 + n % 81919 for n in range(first, 1_000_001))
    if (count, incorrect, currency, total) != (1_000_001-first, 0, "USD", Decimal(cents)/100):
        raise AssertionError(f"Unexpected publication controls: {count}, {incorrect}, {currency}, {total}")
    print(f"Verified {count:,} cited lines, endpoint pairs and USD {total:,.2f}", flush=True)


def test_withdrawal(db):
    verify(db, withdrawn=False)
    with writer(db) as conn:
        source, = conn.execute("SELECT md5('volume-filing-1')::uuid").fetchone()
        started = time.monotonic()
        conn.execute(decision("source", str(source)))
    print(f"Single source withdrawal committed in {time.monotonic()-started:.3f}s", flush=True)
    started = time.monotonic()
    with writer(db) as conn:
        conn.execute("SET LOCAL ROLE em_demo_reader")
        conn.execute("SET LOCAL statement_timeout='5s'")
        ready, visible = conn.execute("""
            SELECT publication.can_read('relationship'),
                   EXISTS(SELECT FROM api.source WHERE id=%s)
        """, (source,)).fetchone()
        if ready or visible:
            raise AssertionError("Withdrawn source or stale projection still visible")
    print(f"Fresh reader excluded the withdrawn source in {time.monotonic()-started:.3f}s", flush=True)
    # Time the fallback independently. A timeout is an availability finding.
    # The rebuilt financial result must still pass the complete controls below.
    with writer(db) as conn:
        conn.execute("SET LOCAL ROLE em_demo_reader")
        conn.execute("SET LOCAL statement_timeout='5s'")
        started = time.monotonic()
        try:
            result = conn.execute("SELECT count(*),sum(amount) FROM api.transfer").fetchone()
        except QueryCanceled:
            conn.rollback()
            print(f"Dirty reader total exceeded the statement limit in {time.monotonic()-started:.3f}s", flush=True)
        else:
            expected = Decimal(sum(1 + n % 81919 for n in range(11, 1_000_001))) / 100
            if result != (999_990, expected):
                raise AssertionError("Dirty reader returned incorrect financial controls")
            print(f"Dirty reader returned the corrected total in {time.monotonic()-started:.3f}s", flush=True)
    started = time.monotonic()
    refresh(db)
    print(f"Post-withdrawal refresh: {time.monotonic()-started:.2f}s", flush=True)
    verify(db, withdrawn=True)
    tables, indexes = storage(db)
    print(f"After rebuild: {tables} table bytes, {indexes} index bytes", flush=True)
