"""Verify edition-wide focus counts and current evidence through the built reader."""
from urllib.parse import parse_qs, urlsplit

from scripts.db import psql
from tests.http_flow import Page
from tests.test_data import uid
from tests.test_suppression import decision


def check_focus(base, db):
    def evidence(n):
        return Page(base + "/evidence/" + uid(n), True)

    first = evidence(202)
    assert "1 of 10 documented transfers link different stated focuses (10.0%)" in first.text
    pinned = parse_qs(urlsplit(first.url).query)
    assert pinned["focus_crosswalk_version"] == ["1"]
    assert "FocusComparison" not in Page(first.url.replace("focus_crosswalk_version=1","focus_crosswalk_version=2"), True).components
    assert "same stated focus" in evidence(203).text
    assert "no stated focus" in evidence(205).text  # Published Z99 has no mapped group.
    assert "no stated focus" in evidence(212).text  # No code for the payer.
    scope = "/network?focus=" + uid(2) + "&from=2025-04-01&to=2025-04-01"
    threshold = Page(base + scope, True)
    assert "1 of 5 documented transfers link different stated focuses (20.0%)" in threshold.text
    below = Page(base + scope + "&category=funds", True)
    assert "not enough records to compare" in below.text and "20.0%" not in below.text
    place = "00000000-0000-0000-0002-000000000002"
    local = Page(base + scope + "&place=" + place + "&role=funding_origin", True)
    assert "Place Fictional North" in local.text and "funding_origin" in local.text
    assert "not enough records to compare" in local.text
    ledger = next(href for href in threshold.controls["inspect-calculation-records"] if "metric=stated_focus_rate" in href)
    records = Page(base + ledger, True)
    assert {urlsplit(href).path for href in records.controls["open-calculation-record"]} == {
        "/evidence/" + uid(n) for n in (202, 203, 204, 205, 212)
    }
    assert parse_qs(urlsplit(ledger).query)["data_version"] == pinned["data_version"]
    source = next(link for link in first.controls["inspect-value-source"] if uid(18500) in link)
    assert urlsplit(source).fragment.startswith("attribute-")
    assert "B29" in Page(base + source, True).text

    # Remove a same-focus transfer. The remaining different pair's rate must change.
    psql(decision("assertion", uid(203)), db)
    try:
        changed = evidence(202)
        assert changed.data_versions.isdisjoint(first.data_versions)
        assert "1 of 9 documented transfers link different stated focuses (11.1%)" in changed.text
        assert "different stated focus" not in Page(first.url, True).text
    finally:
        psql(decision("assertion", uid(203), "release"), db)

    psql(decision("source", uid(18500)), db)
    try:
        changed = evidence(202)
        assert "no stated focus" in changed.text and "B29" not in changed.text
    finally:
        psql(decision("source", uid(18500), "release"), db)
    print("Focus comparisons, code locators, scoped denominators, minimum count and edition changes passed.")
