"""Compile bounded first pages from the synthetic reader's repeatable-read edition."""
from gzip import decompress
import json
from psycopg.rows import dict_row
from scripts.db import ROOT


def mechanism_parameters(catalog):
    parameters = (
        ('recent_formation','maximumDays'), ('single_source_committee','minimumPercent'),
        ('multi_step_chain','minimumSteps'), ('post_election_disclosure','minimumDaysAfter'),
        ('pass_through_spending','minimumReceiptPercent'), ('pass_through_spending','minimumSpendingPercent'),
        ('pass_through_spending','maximumDays'),
    )
    return [catalog[method]['1']['parameters'][key] for method,key in parameters]


def mechanism_rows(reader, roots, catalog):
    return reader.execute("""SELECT * FROM api.organization_mechanisms(
        %s::uuid[],NULL,NULL,NULL,NULL,NULL,%s,%s,%s,%s,%s,%s,%s)""",(roots,*mechanism_parameters(catalog)))


def compile_contests(pg, index, catalog, permitted, safe_assertions, names, incomplete_receipts):
    index.execute("CREATE TABLE contest_page(id TEXT PRIMARY KEY, page TEXT NOT NULL)")
    queries = json.loads((ROOT / "governance/watch-index-v1.json").read_text())["queries"]
    complete_labels = index.execute(queries["publicEntry"]).fetchone() is not None
    with pg.cursor(row_factory=dict_row) as c:
        def read(sql, args=()):
            return c.execute(sql, args).fetchall()

        contests = read("""SELECT DISTINCT contest_id FROM api.contest_filing WHERE record_type='contest_candidate' ORDER BY contest_id""")
        for row in contests:
            contest = row["contest_id"]
            filings = read("""SELECT * FROM api.contest_filing WHERE contest_id=%s AND record_type<>'schedule_e'
                            ORDER BY candidate_id,source_id""", (contest,))
            totals = read("""SELECT * FROM api.contest_total_detail WHERE contest_id=%s
                           ORDER BY dimension,complete DESC,known_amount DESC NULLS LAST,spender,candidate_id,indicator""", (contest,))
            lines = read("""SELECT * FROM api.contest_expenditure WHERE contest_id=%s ORDER BY source_id LIMIT 21""",(contest,))
            roster = [r for r in filings if r["record_type"]=="contest_candidate"]
            spenders = [r["spender"] for r in totals if r["spender"]]
            steps = read("SELECT * FROM api.contest_receipt_trace(%s::uuid[])", (spenders,)) if spenders else []
            labels = []
            if complete_labels:
                # The full edition has already reconciled label membership and citation rights.
                targets = json.dumps([str(spender) for spender in spenders])
                labels = [json.loads(decompress(blob)) for (blob,) in index.execute(queries["organizationMechanisms"], (targets,))]
            elif any(index.execute("SELECT local_cash FROM org WHERE id=?", (str(org),)).fetchone() != (1,) for org in spenders):
                # Partial indexes still need the source calculation to prove coverage.
                labels = mechanism_rows(c, spenders, catalog).fetchall()
                for label in labels:
                    label["evidence"] = [p for item in label["evidence"] for p in (item if isinstance(item,list) else [item])]
                    label["scope_count"] = str(label["scope_count"])
            if any(str(org) not in names for org in spenders):
                continue
            if any(str(step["payee"]) in incomplete_receipts or step["payer_name"] and str(step["payer"]) not in names
                   for step in steps):
                continue
            # The ordinary reader counts all matching subjects. A distributable
            # snapshot must also reproduce that population from permitted cases.
            def eligible_label(label):
                (stored,) = index.execute("SELECT labels FROM org WHERE id=?", (str(label["entity_id"]),)).fetchone()
                return any(item["method"]==label["method"] and item["unit"]==label["unit"]
                           and str(item["scopeCount"])==label["scope_count"] for item in json.loads(stored))
            if not all(eligible_label(label) for label in labels):
                continue
            evidence = [p for r in [*steps,*labels] for p in r["evidence"]]
            # A compiled file has stricter distribution permissions than local
            # display. Use the live reader whenever a referenced record differs.
            if any(str(r["source_id"]) not in permitted for r in [*filings,*lines,*evidence]):
                continue
            if any(r["name_source_id"] and str(r["name_source_id"]) not in permitted for r in totals):
                continue
            if any(p.get("assertion_id") and str(p["assertion_id"]) not in safe_assertions for p in evidence):
                continue
            # A total may cover additional filing pages. They must all have
            # the same rights, even though only twenty lines appear initially.
            if any(str(r["source_id"]) not in permitted for r in read(
                    "SELECT source_id FROM api.contest_expenditure WHERE contest_id=%s", (contest,))):
                continue
            page = dict(filings=filings,roster=roster,totals=totals,steps=steps,labels=labels,lines=lines[:20],
                        next=str(lines[19]["source_id"]) if len(lines)>20 else None)
            index.execute("INSERT INTO contest_page VALUES (?,?)", (contest,json.dumps(page,default=str,sort_keys=True)))
