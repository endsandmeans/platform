"""Exercise the production tree, its published scope and its denominator ledgers."""
from collections import Counter
from decimal import Decimal
from urllib.parse import parse_qs, urlsplit

from scripts.db import writer
from tests.http_flow import Page
from tests.test_data import uid
from tests.test_suppression import decision


class TreePage(Page):
    def __init__(self, url):
        self.nodes = []
        self.lines = []
        self.anchors = set()
        super().__init__(url, True)

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if attributes.get('id'):
            self.anchors.add(attributes['id'])
        if 'data-tree-node' in attributes:
            self.nodes.append(attributes['data-tree-node'])
        if 'data-assertion' in attributes:
            self.lines.append(attributes['data-assertion'])
        super().handle_starttag(tag, attrs)


def check_tree(base, db):
    origin = uid(1)
    path = base + '/funding-tree/' + origin + '?category=funds'
    page = TreePage(path)
    assert 'FundingTree' in page.components, page.text[:800]
    assert Counter(page.nodes) == Counter(uid(n) for n in [1,2,3,4]), page.nodes
    assert set(page.lines) == {uid(n) for n in [202,203,204,205]}, page.lines
    assert 'Cycle returns to' in page.text and 'Share unavailable' in page.text
    assert 'different stated focus' in page.text and '1 of 9' in page.text
    assert all(key in parse_qs(urlsplit(page.url).query) for key in ('tree_version','data_version','focus_crosswalk_version'))
    assert 'FundingTree' not in TreePage(page.url.replace('tree_version=1','tree_version=2')).components

    funding = TreePage(base + '/funding-tree/' + uid(18001))
    assert 'Receipt from an undisclosed source' in funding.text
    topics = {parse_qs(urlsplit(url).query)["explainer"][0] for url in funding.controls["open-editorial-explainer"]}
    assert "nonprofit_disclosure" in topics
    assert any(parse_qs(urlsplit(url).query).get("explainer")==["focus_codes"]
               for url in page.controls["open-editorial-explainer"])
    assert '1 smaller transfer' in funding.text and 'Prepare the fictional index.' in funding.text
    ledger = next(h for h in funding.controls['inspect-calculation-records']
                  if (q := parse_qs(urlsplit(h).query)).get('metric') == ['funding_tree']
                  and q.get('entity') == [uid(18002)] and q.get('direction') == ['incoming'] and q.get('currency') == ['USD'])
    records = Page(base + ledger, True)
    links = records.controls['open-calculation-record']
    assert len(links) == 3 and sum('participant-line-' in h for h in links) == 2, links
    link = next(h for h in links if 'participant-line-' in h)
    assert urlsplit(link).fragment in TreePage(base + link).anchors
    # All three levels use the same independent ledger rows. Include outgoing amounts
    # that are outside the displayed branch and individual receipts in their denominators.
    with writer(db) as c:
        c.execute('SET LOCAL ROLE em_reader')
        assert not c.execute("""SELECT * FROM api.funding_tree_level(%s,NULL,NULL,NULL,NULL,NULL,true,101,.02,NULL)""",
                               ([uid(18001)],)).fetchall()
        c.execute('SET LOCAL ROLE em_demo_reader')
        c.execute('SET LOCAL jit=off')
        for filters in ((None,None,None,None,None),('funds','2025-01-01','2025-12-31',None,None)):
            args = ([uid(18001)], *filters)
            live = c.execute("""SELECT * FROM api.funding_tree_level(%s,%s,%s,%s,%s,%s,true,101,.02,NULL)""",
                             args).fetchall()
            canonical = c.execute("""SELECT * FROM api.funding_tree_rows(%s,%s,%s,%s,%s,%s,true,101,.02,NULL,false)""",
                                  args).fetchall()
            assert live == canonical, (filters, live, canonical)
            selected = c.execute("""SELECT assertion_id,out_share,in_share,shares_complete FROM
                api.funding_tree_live_level(%s,%s,%s,%s,%s,%s,true,101,.02,NULL,false)""", args).fetchall()
            assert selected == [(row[0], None, None, False) for row in canonical]
        level = [uid(18001)]
        seen = set(level)
        for _ in range(3):
            rows = c.execute("""SELECT assertion_id,payer,payee,amount,currency,out_share,in_share
                FROM api.funding_tree_level(%s,NULL,NULL,NULL,NULL,NULL,true,101,.02)""",(level,)).fetchall()
            expected_ids = {row[0] for row in c.execute("""SELECT assertion_id
                FROM api.scoped_org_transfers(NULL,NULL,NULL,NULL,NULL) WHERE payer=ANY(%s::uuid[])""",(level,))}
            assert expected_ids == {row[0] for row in rows if row[1] is not None}
            for assertion,payer,payee,amount,unit,outgoing,incoming in rows:
                if payer is None or amount is None:
                    continue
                for entity,side,actual in ((payer,'outgoing',outgoing),(payee,'incoming',incoming)):
                    amounts = [r[0] for r in c.execute("""SELECT amount FROM api.scoped_org_transfers(NULL,NULL,NULL,NULL,NULL)
                        WHERE (CASE WHEN %s='outgoing' THEN payer ELSE payee END)=%s AND currency=%s""",(side,entity,unit))]
                    if side == 'incoming':
                        amounts += [r[0] for r in c.execute("""SELECT p.amount FROM api.contributor_receipts i,
                            LATERAL jsonb_to_recordset(i.records) p(committee uuid,currency text,amount numeric)
                            WHERE p.committee=%s AND p.currency=%s""",(entity,unit))]
                    if any(a is None or a < 0 for a in amounts) or not sum(amounts):
                        assert actual is None
                    else:
                        expected = Decimal(amount)*100/sum(amounts)
                        assert abs(Decimal(actual)-expected) <= Decimal('.00005'), (assertion,side,actual,expected)
            level = list({str(row[2]) for row in rows} - seen)
            seen.update(level)
            if not level:
                break
        c.execute('RESET ROLE')
        c.execute(decision('assertion',uid(203)))
    try:
        fresh = TreePage(path)
        assert uid(203) not in fresh.lines and uid(3) not in fresh.nodes
        assert 'FundingTree' not in TreePage(page.url).components
    finally:
        with writer(db) as c:
            c.execute(decision('assertion',uid(203),'release'))
    print('Funding tree levels, repeated nodes, scope, currency ledgers and withdrawal passed.',flush=True)


def check_tree_limit(base, db):
    from unittest.mock import patch
    from tests.test_accounting_properties import Line, write_filing
    from scripts.volume import check_funding_tree_page

    day = '2036-01-08'
    path = base + '/funding-tree/' + uid(1) + '?from=' + day + '&to=' + day
    with patch('tests.test_accounting_properties.BOOKED',day):
        with writer(db) as c:
            for key,cents in ((4300,199),(4301,200),(4302,9601)):
                write_filing(c,key,1,Line(1,2,'GBP',cents,'accepted'))
            def shares():
                c.execute('SET LOCAL ROLE em_demo_reader')
                result = c.execute("""SELECT amount,small,out_share,in_share FROM api.funding_tree_level(
                    %s,NULL,%s,%s,NULL,NULL,true,101,.02) WHERE currency='GBP'""",([uid(1)],day,day)).fetchall()
                c.execute('RESET ROLE')
                return {Decimal(amount): (small,out_share,in_share) for amount,small,out_share,in_share in result}
            rows = shares()
            assert rows[Decimal('1.99')] == (True,'1.9900','1.9900')
            assert rows[Decimal('2')] == (False,'2.0000','2.0000')
            write_filing(c,4303,1,Line(1,3,'GBP',-1,'accepted'))
            assert shares()[Decimal('2')] == (False,None,'2.0000')
            c.rollback()
        with writer(db) as c:
            for key in range(4100,4200):
                write_filing(c,key,1,Line(1,2,'CAD',100,'accepted'))
        assert len(TreePage(path).lines) == 100
        with writer(db) as c:
            write_filing(c,4200,1,Line(1,2,'CAD',100,'accepted'))
    limited = TreePage(path)
    with writer(db) as connection:
        expected = connection.execute("""
            SELECT a.id::text,a.source_id::text,a.locator FROM core.assertion a
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE a.dataset='synthetic' AND a.subject=%s AND t.currency='CAD' AND t.booked_on=%s
            ORDER BY a.id LIMIT 20""", (uid(1), day)).fetchall()
    citation, locator = check_funding_tree_page(limited, expected)
    assert locator in Page(base + citation, True).parts
    assert len(limited.lines) == 20 and 'One-step view' in limited.text
    assert uid(2) in limited.controls['continue-funding-tree'][0]
    assert '0.9901%' in limited.text
    filings = list(limited.lines)
    current = limited
    while current.controls.get('next-funding-tree-page'):
        current = TreePage(base + current.controls['next-funding-tree-page'][0])
        assert '0.9901%' in current.text
        filings.extend(current.lines)
    assert len(filings) == len(set(filings)) == 101
    assert 'first-funding-tree-page' in current.controls
    ledger = Page(base + next(h for h in limited.controls['inspect-calculation-records'] if parse_qs(urlsplit(h).query).get('metric')==['funding_tree'] and 'currency=CAD' not in h),True)
    links = set()
    while True:
        links.update(ledger.controls['open-calculation-record'])
        if 'next-calculation-records' not in ledger.controls:
            break
        ledger = Page(base + ledger.controls['next-calculation-records'][0],True)
    assert len(links) == 101, len(links)
    print('The 100-line tree and the complete 101-line fallback ledger passed.',flush=True)
