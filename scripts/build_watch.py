"""Compile export-eligible synthetic filings in one publication snapshot."""
from scripts.funding_tree_index import compile_filing_clocks, compile_filter_options, compile_funding_tree
from scripts.contest_index import compile_contests, mechanism_parameters, mechanism_rows
from scripts.profile_overview_index import compile_profile_overviews
from scripts.profile_receipt_trace_index import compile_profile_receipt_traces
from scripts.profile_records_index import compile_profile_records
import contextlib
from datetime import datetime, timezone
import fcntl
import gzip
import json
import hashlib
from itertools import groupby
import re
from pathlib import Path
import shutil
import sqlite3
import subprocess
import tempfile
from scripts.db import ROOT, database, writer

POLICY = ROOT / 'apps/web/ui/metric-registry.json'
def compiler_revision():
    # The static serializer and the database compiler share this format.
    # A wording or method change must invalidate previously rendered bytes.
    files = [
        ROOT / 'scripts/build_watch.py', ROOT / 'scripts/funding_tree_index.py', ROOT / 'scripts/contest_index.py',
        ROOT / 'scripts/profile_overview_index.py', ROOT / 'scripts/profile_receipt_trace_index.py',
        ROOT / 'scripts/profile_records_index.py', ROOT / 'scripts/render_watch.mjs',
        ROOT / 'governance/watch-index-v1.json', ROOT / 'governance/explorer-wording.json',
        ROOT / 'governance/public-wording.json', POLICY, ROOT / 'package-lock.json',
        *(ROOT / 'apps/web/lib').glob('watch*.ts'),
        *(ROOT / 'apps/web/lib/queries').glob('*Watch*.ts'),
        ROOT / 'apps/web/lib/organizationAttributes.ts', ROOT / 'apps/web/lib/metrics.ts',
        ROOT / 'apps/web/lib/mechanismMethods.ts', ROOT / 'apps/web/ui/brand.ts',
        ROOT / 'apps/web/ui/format.ts', ROOT / 'apps/web/ui/navigation.ts',
        ROOT / 'apps/web/ui/copy.ts', ROOT / 'apps/web/ui/sharedView.ts',
        *(ROOT / 'migrations').glob('[0-9]*.sql'),
    ]
    digest = hashlib.sha256()
    for path in sorted(files):
        digest.update(str(path.relative_to(ROOT)).encode() + b'\0')
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def directory(db):
    # The DB name is supplied by libpq, never by a request.
    key = hashlib.sha256(db.encode()).hexdigest()[:24]
    return ROOT / ('.scratch/watch' if db.startswith(('em_test_', 'em_volume_')) else '.local/watch') / key


def pointers(value):
    if isinstance(value, list):
        for member in value:
            yield from pointers(member)
    elif isinstance(value, dict):
        yield value


def watch_pattern_rows(reader, catalog):
    (can_batch,) = reader.execute("SELECT pg_has_role(session_user,'em_funding_lookup','SET')").fetchone()
    if not can_batch:
        yield from mechanism_rows(reader, None, catalog)
        return
    parameters = mechanism_parameters(catalog)

    def read(targets, *, evidence_only):
        # The compiler has a writer connection but normally runs as the demo
        # reader. Restore that role before handling any returned evidence.
        with reader.transaction():
            reader.execute("SET LOCAL ROLE em_funding_lookup")
            (result,) = reader.execute("""
                SELECT core.mixed_pattern_summary(%s::uuid[],NULL,NULL,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """, (targets, *parameters, evidence_only, not evidence_only)).fetchone()
            reader.execute("SET LOCAL ROLE em_demo_reader")
        return result

    summary = read([], evidence_only=False)
    methods_by_entity = {}
    for method, entities in (summary["population"] or {}).items():
        for entity in entities:
            methods_by_entity.setdefault(entity, set()).add(method)
    entities = sorted(methods_by_entity)
    batch_size = 500
    for start in range(0, len(entities), batch_size):
        page = entities[start:start + batch_size]
        expected = {(entity, method) for entity in page for method in methods_by_entity[entity]}
        ledger = read(page, evidence_only=True)["ledger"]
        if {(row["entity_id"], row["method"]) for row in ledger} != expected:
            raise RuntimeError("Mixed pattern evidence disagrees with the compiled population")
        for row in ledger:
            yield (row["entity_id"], row["method"], row["unit"], row["observed"], row["evidence"],
                   summary["counts"][row["method"]])


def citation(row):
    path = '/source/' + str(row['source_id'])
    if row.get('assertion_id'):
        path += '?assertion=' + str(row['assertion_id'])
    if row.get('source_anchor'):
        return path + '#' + str(row['source_anchor'])
    if row.get('attribute_id'):
        return path + '#attribute-entry-' + str(row['attribute_id'])
    if row.get('objective_ordinal') is not None:
        return path + '#objective-entry-' + str(row['objective_ordinal'])
    return path


def write_profile_diagram(pg, db, safe_assertions, divisions):
    """Keep the complete unfiltered diagram's cutoffs and payer totals."""
    with pg.cursor(name="profile_diagram") as cursor:
        cursor.itersize = 4096
        cursor.execute("""
            WITH eligible AS MATERIALIZED (SELECT assertion_id,payer,currency,amount FROM api.transfer),
            boundaries AS (
                SELECT currency,percentile_disc(ARRAY[%s,%s]::double precision[])
                    WITHIN GROUP (ORDER BY abs(amount)) AS cut
                FROM eligible WHERE amount IS NOT NULL GROUP BY currency
            )
            SELECT 'eligibility',assertion_id::text,NULL::text,NULL::text,NULL::text,NULL::boolean FROM eligible
            UNION ALL SELECT 'boundary',currency,NULL,cut[1]::text,cut[2]::text,NULL FROM boundaries
            UNION ALL SELECT 'payer',payer::text,currency,sum(abs(amount))::text,NULL,bool_and(amount IS NOT NULL)
                FROM eligible GROUP BY payer,currency
        """, (1 / divisions,2 / divisions))
        for kind, key, currency, value, upper, complete in cursor:
            if kind == "eligibility":
                if key not in safe_assertions:
                    db.execute("DELETE FROM profile_diagram_boundary")
                    db.execute("DELETE FROM profile_diagram_total")
                    break
            elif kind == "boundary":
                db.execute("INSERT INTO profile_diagram_boundary VALUES (?,?,?)", (key,value,upper))
            else:
                db.execute("INSERT INTO profile_diagram_total VALUES (?,?,?,?)", (key,currency,value,complete))
        else:
            db.execute("INSERT INTO profile_diagram_coverage VALUES (1)")


def write_profile_transfer_history(pg, db, permitted):
    (can_read,) = pg.execute("SELECT pg_has_role(session_user,'em_funding_lookup','SET')").fetchone()
    if not can_read:
        return
    complete = True
    with pg.transaction():
        previous_work_mem, = pg.execute("SHOW work_mem").fetchone()
        pg.execute("SET LOCAL ROLE em_funding_lookup; SET LOCAL work_mem='128MB'")
        with pg.cursor(name="profile_transfer_history") as cursor:
            cursor.itersize = 4096
            cursor.execute("""SELECT source_id,payer,payee,claim_key,revision,locator,amount,currency,
                publisher_filed_at,filing_period,first_published_at FROM core.synthetic_profile_transfer_history
                ORDER BY claim_key,revision""")
            for source, *fields in cursor:
                if str(source) not in permitted:
                    complete = False
                    break
                line = tuple(
                    value.isoformat() if isinstance(value, datetime) else str(value) if value is not None else None
                    for value in fields
                )
                db.execute("""INSERT INTO profile_transfer_history(source_id,payer,payee,claim_key,revision,locator,
                    amount,currency,publisher_filed_at,filing_period,first_published_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
                    (str(source), *line))
        pg.execute("SET LOCAL ROLE em_demo_reader")
        pg.execute("SELECT set_config('work_mem',%s,true)", (previous_work_mem,))
    if complete:
        db.execute("INSERT INTO profile_transfer_history_coverage VALUES (1)")
    else:
        db.execute("DELETE FROM profile_transfer_history")


def write_profile_filing_details(pg, db, permitted, organizations):
    statements = (
        ("""SELECT entity_id,source_id,attribute,series,revision,value,locator,is_current,
                publisher_filed_at,filing_period,first_published_at FROM api.disclosure_attribute
            WHERE dataset='synthetic' ORDER BY entity_id,attribute,series,revision,source_id,locator,attribute_id""",
         "INSERT INTO profile_attribute_history VALUES (?,?,?,?,?,?,?,?,?,?,?)"),
        ("""SELECT entity_id,source_id,fact,value,locator,is_current,publisher_filed_at,filing_period,first_published_at
            FROM api.typed_disclosure_clock WHERE dataset='synthetic' AND is_current
            ORDER BY entity_id,fact,source_id,locator,fact_key""",
         "INSERT INTO profile_typed_disclosure_history VALUES (?,?,?,?,?,?,?,?,?)"),
    )
    with pg.cursor(name="profile_filing_details") as cursor:
        cursor.itersize = 4096
        for select, insert in statements:
            cursor.execute(select)
            for subject, source, *fields in cursor:
                if str(subject) not in organizations:
                    continue
                if str(source) not in permitted:
                    db.execute("DELETE FROM profile_attribute_history")
                    db.execute("DELETE FROM profile_typed_disclosure_history")
                    return
                values = tuple(value.isoformat() if isinstance(value, datetime) else value for value in fields)
                db.execute(insert, (str(subject), str(source), *values))
    db.execute("INSERT INTO profile_filing_details_coverage VALUES (1)")


def write_publication_source_context(pg, index):
    coverage, credits = pg.execute("""
        SELECT (SELECT max(coalesce((publisher_filed_at AT TIME ZONE 'UTC')::date,
                     CASE WHEN filing_period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN filing_period::date END))::text
                FROM api.filing_clock),
               coalesce((SELECT jsonb_agg(to_jsonb(credit) ORDER BY attribution) FROM (
                   SELECT attribution,min(id::text) source_id FROM api.source GROUP BY attribution
               ) credit),'[]'::jsonb)
    """).fetchone()
    index.execute("INSERT INTO publication_source_context VALUES (?)", (json.dumps(dict(coverage=coverage, credits=credits)),))


def write_index(pg, dest, edition):
    catalog = json.loads(POLICY.read_text())
    with contextlib.closing(sqlite3.connect(dest/'records.sqlite')) as db:
        db.executescript("""
          PRAGMA journal_mode=OFF;
          CREATE TABLE org(id TEXT PRIMARY KEY,name TEXT NOT NULL,kind TEXT,local_cash INTEGER NOT NULL DEFAULT 0,attributes TEXT NOT NULL DEFAULT '[]',labels TEXT NOT NULL DEFAULT '[]');
          CREATE TABLE organization_comparison(id TEXT PRIMARY KEY,records BLOB NOT NULL);
          CREATE TABLE organization_mechanisms(id TEXT NOT NULL,label BLOB NOT NULL);
          CREATE TABLE profile_diagram_coverage(complete INTEGER NOT NULL);
          CREATE TABLE profile_diagram_boundary(currency TEXT PRIMARY KEY,small TEXT,medium TEXT);
          CREATE TABLE profile_diagram_total(payer TEXT NOT NULL,currency TEXT NOT NULL,gross TEXT,
            complete INTEGER NOT NULL,PRIMARY KEY(payer,currency)) WITHOUT ROWID;
          CREATE TABLE profile_transfer_history_coverage(complete INTEGER NOT NULL);
          CREATE TABLE profile_transfer_history(payer TEXT,payee TEXT,claim_key TEXT NOT NULL,revision INTEGER NOT NULL,
            source_id TEXT NOT NULL,locator TEXT NOT NULL,amount TEXT,currency TEXT NOT NULL,publisher_filed_at TEXT,
            filing_period TEXT,first_published_at TEXT);
          CREATE TABLE profile_filing_details_coverage(complete INTEGER NOT NULL);
          CREATE TABLE profile_attribute_history(entity_id TEXT NOT NULL,source_id TEXT NOT NULL,attribute TEXT NOT NULL,
            series TEXT NOT NULL,revision INTEGER NOT NULL,value TEXT,locator TEXT NOT NULL,is_current INTEGER NOT NULL,
            publisher_filed_at TEXT,filing_period TEXT,first_published_at TEXT);
          CREATE TABLE profile_typed_disclosure_history(entity_id TEXT NOT NULL,source_id TEXT NOT NULL,fact TEXT NOT NULL,
            value TEXT,locator TEXT NOT NULL,is_current INTEGER NOT NULL,publisher_filed_at TEXT,filing_period TEXT,
            first_published_at TEXT);
          CREATE TABLE profile_relationship_coverage(complete INTEGER NOT NULL);
          CREATE TABLE profile_relationship_edge(assertion_id TEXT PRIMARY KEY,payload BLOB NOT NULL) WITHOUT ROWID;
          CREATE TABLE profile_relationship_diagram(assertion_id TEXT PRIMARY KEY,payload BLOB NOT NULL) WITHOUT ROWID;
          CREATE TABLE profile_relationship_total(organization TEXT,currency TEXT,direction TEXT,payload BLOB NOT NULL,
            PRIMARY KEY(organization,currency,direction)) WITHOUT ROWID;
          CREATE TABLE profile_organization_overview(organization TEXT PRIMARY KEY,payload BLOB NOT NULL) WITHOUT ROWID;
          CREATE TABLE publication_source_context(payload TEXT NOT NULL);
          CREATE TABLE profile_receipt_trace(organization TEXT PRIMARY KEY,payload BLOB NOT NULL) WITHOUT ROWID;
          CREATE TABLE race(id TEXT PRIMARY KEY,name TEXT NOT NULL);
          CREATE TABLE race_source(race TEXT,source TEXT,declaration TEXT,locator TEXT,PRIMARY KEY(race,source,declaration));
          CREATE TABLE entry(id INTEGER PRIMARY KEY,record TEXT,source TEXT,kind TEXT,title TEXT,locator TEXT,category TEXT,first TEXT,last TEXT,updated TEXT,attribution TEXT,terms TEXT,filing_clock TEXT,release_clock TEXT);
          CREATE TABLE member(org TEXT,entry INTEGER,PRIMARY KEY(org,entry)) WITHOUT ROWID;
          CREATE TABLE source(id TEXT PRIMARY KEY);
          CREATE TABLE cash(entry INTEGER PRIMARY KEY,payer TEXT,payee TEXT,amount TEXT,currency TEXT,known_payer INTEGER);
          CREATE TABLE geography(record TEXT,place TEXT,role TEXT);
        """)
        documents = {}
        complete_home = True
        for source, key, day, retrieved, attribution, terms, export in pg.execute("""
                SELECT id,source_key,coalesce(filed_on,published_on),retrieved_at,attribution,terms_url,export_allowed
                FROM api.source WHERE dataset='synthetic' ORDER BY id"""):
            if export:
                documents[str(source)] = (key,day,retrieved,attribution,terms)
            else:
                complete_home = False
        clocks = {
            str(source): filed.astimezone(timezone.utc).isoformat() if filed else period
            for source, filed, period in pg.execute(
                'SELECT source_id,publisher_filed_at,filing_period FROM api.filing_clock')
            if str(source) in documents
        }
        permitted = set(documents)
        db.executemany('INSERT INTO source VALUES (?)', ((id,) for id in documents))
        released = {(str(source),fact): stamp for source,fact,stamp in pg.execute(
            'SELECT source_id,fact_key,first_published_at FROM api.watch_release')}
        eligible_entities = {}
        name_fields = {}
        for entity, kind, name, name_source, type_source, name_attribute in pg.execute("""
            SELECT id,kind,name,name_source_id,type_source_id,name_attribute_id FROM api.entity
            WHERE dataset='synthetic' AND kind<>'person' ORDER BY id
        """):
            if str(name_source) in permitted and str(type_source) in permitted:
                eligible_entities[str(entity)] = (kind, name)
                if name_attribute:
                    name_fields[str(entity)] = (name,str(name_source),str(name_attribute))
        names = {entity: name for entity, (kind, name) in eligible_entities.items()
                 if kind == 'organization'}
        memberships = []
        for entity, source in pg.execute("""
            SELECT entity_id,source_id FROM api.entity_source
            WHERE dataset='synthetic' ORDER BY entity_id,source_id
        """):
            entity, source = str(entity), str(source)
            if entity in names:
                if source in permitted:
                    memberships.append((entity, source))
                else:
                    del names[entity]
        safe_entities = {entity for entity, (kind, _) in eligible_entities.items()
                         if kind != 'organization' or entity in names}
        identifiers = {}
        for entity, namespace, identifier, source in pg.execute("""
            SELECT entity_id,namespace,identifier,source_id FROM api.entity_identifier
            ORDER BY entity_id,namespace,identifier,source_id
        """):
            if str(entity) in names and str(source) in permitted:
                identifiers.setdefault(str(entity), set()).add((namespace, identifier))
        for entity, name in names.items():
            parts = [namespace + ' ' + identifier for namespace, identifier
                     in sorted(identifiers.get(entity, ()))]
            db.execute('INSERT INTO org(id,name) VALUES (?,?)',
                       (entity, ' · '.join([name, *parts])))
        for race,name,source,declaration,locator in pg.execute("SELECT * FROM api.race_filing ORDER BY race_id,declaration_source,locator"):
            db.execute('INSERT OR IGNORE INTO race VALUES (?,?)',(str(race),name))
            db.execute('INSERT OR IGNORE INTO race_source VALUES (?,?,?,?)',(str(race),str(source),str(declaration),locator))
        safe_assertions = set()

        def add(record, source_id, fact, title, locator, members, category=None, first=None, last=None):
            source = str(source_id)
            if source not in documents:
                return
            key, filed, retrieved, attribution, terms = documents[source]
            release = released.get((source, fact))
            # Atom requires an update instant. Show the separate filing and
            # publication clocks explicitly, including missing receipts.
            stamp = (release or retrieved).astimezone(timezone.utc).isoformat().replace('+00:00','Z')
            start = (first or last) if category is not None else filed
            end = (last or first) if category is not None else filed
            row = db.execute('INSERT INTO entry VALUES (NULL,?,?,?,?,?,?,?,?,?,?,?,?,?)', (
                str(record),source,fact,title or key,locator,category,
                str(start) if start else None, str(end) if end else None,
                stamp,attribution,terms,clocks.get(source),release.isoformat() if release else None)).lastrowid
            db.executemany('INSERT OR IGNORE INTO member VALUES (?,?)',
                           [(id,row) for id in sorted({str(m) for m in members}) if id in names])

        for source, (key, *_) in documents.items():
            add(source,source,'source',key,key,[])
        with pg.cursor(name='watch_records') as records:
            records.itersize = 2048
            records.execute('SELECT id,subject,object,predicate,source_id,locator,date_from,date_to FROM api.watch_relationship ORDER BY id')
            for id,subject,obj,predicate,source,locator,first,last in records:
                if str(subject) in safe_entities and str(obj) in safe_entities and str(source) in permitted:
                    safe_assertions.add(str(id))
                    add(id,source,'assertion/'+str(id),documents[str(source)][0]+' · '+locator,
                        locator,[subject,obj],predicate,first,last)
        with pg.cursor(name='watch_fields') as fields:
            fields.itersize = 2048
            fields.execute("""SELECT id,entity_id,source_id,locator,value FROM api.entity_attribute
                WHERE classification='documented' AND is_current AND attribute IN ('name','type','registration_detail','stated_mission')
                ORDER BY id""")
            for id,org,source,locator,value in fields:
                if str(org) in names:
                    add(id,source,'attribute/'+str(id),value,locator,[org])
        for org,source,fact,title,locator in pg.execute("""SELECT entity_id,source_id,fact_key,value,locator
            FROM api.typed_disclosure_entry WHERE is_current ORDER BY source_id,fact_key,entity_id"""):
            if str(org) in names:
                add(org,source,fact,title,locator,[org])
        for org,source,line,participant,role in pg.execute("""SELECT committee_id,source_id,line_no,organization_id,role
            FROM api.participant_locator ORDER BY source_id,line_no"""):
            if str(org) in names:
                add(org,source,'participant/'+str(line),role,'participant-line-'+str(line),[org,participant])
        for org,source,line,namespace,identifier in pg.execute("""SELECT entity_id,source_id,line_no,namespace,identifier
            FROM api.identifier_locator ORDER BY source_id,line_no"""):
            if str(org) in names:
                add(org,source,'identifier/'+str(line),namespace+' '+identifier,'participant-line-'+str(line),[org])
        db.execute('CREATE INDEX entry_source ON entry(source,kind)')
        complete_tree = complete_home and bool(names)
        db.execute("""INSERT OR IGNORE INTO member SELECT m.org,filing.id FROM member m
            JOIN entry item ON item.id=m.entry JOIN entry filing ON filing.source=item.source AND filing.kind='source'""")
        source_entries = dict(db.execute("SELECT source,id FROM entry WHERE kind='source'"))
        db.executemany('INSERT OR IGNORE INTO member VALUES (?,?)',
            ((entity, source_entries[source]) for entity, source in memberships if entity in names))
        db.executemany('INSERT INTO geography VALUES (?,?,?)',[(str(r),str(p),role) for r,p,role in pg.execute('SELECT assertion_id,place_id,role FROM api.place ORDER BY assertion_id,place_id,role') if str(r) in safe_assertions])
        def safe(e):
            cites=list(pointers(e))
            return cites and all(str(p.get('source_id')) in permitted and
               (not p.get('assertion_id') or str(p['assertion_id']) in safe_assertions) for p in cites)
        # Reuse the profile computation. Preserve field-level withholding when
        # the evidence needed for a calculated value is ineligible for export.
        incomplete_receipts = set()
        # A compiled public homepage is reusable only for a complete exportable
        # population. Restricted editions keep their normal live reader.
        pattern_counts = {}
        pairs = []
        steps = {}
        selected = set()
        if complete_home and names:
            pairs = [(str(first),str(last)) for first,last in pg.execute(
                "SELECT incoming,outgoing FROM api.public_entry_chain ORDER BY currency,position")]
            selected = {record for pair in pairs for record in pair}

        if names:
            # Some organizations have neither a peer jurisdiction nor a
            # committee-specific measure. Their scoped strip depends only on
            # their own documented receipts and spending. A missing export
            # permission anywhere on that ledger requires the canonical path.
            local_cash = set(names)
            db.execute('CREATE INDEX entry_record ON entry(record)')
            with pg.cursor(name='watch_cash') as postings:
                postings.itersize = 2048
                postings.execute("""SELECT assertion_id,payer,payee,amount::text,currency,source_id,first_period
                  FROM api.documented_transfer_scope ORDER BY assertion_id""")
                for assertion, payer, payee, amount, currency, source, period in postings:
                    if str(assertion) not in safe_assertions:
                        # Omitted transfers can still change another payment's denominator.
                        complete_tree = False
                        incomplete_receipts.add(str(payee))
                        local_cash.difference_update((str(payer),str(payee)))
                        continue
                    record, subject, target = str(assertion), str(payer), str(payee)
                    if record in selected and subject in name_fields and target in name_fields:
                        src, src_source, src_attr = name_fields[subject]
                        dst, dst_source, dst_attr = name_fields[target]
                        steps[record] = dict(id=record, assertion_id=record, subject=subject, object=target,
                            src=src, src_source_id=src_source, src_attribute_id=src_attr,
                            dst=dst, dst_source_id=dst_source, dst_attribute_id=dst_attr,
                            source_id=str(source), filter_start_period=period, currency=currency, amount=amount,
                            classification="documented", challenged=False)
                    db.execute("""INSERT INTO cash
                       SELECT id,?,?,?,?,? FROM entry WHERE record=? AND kind=?""",
                       (str(payer),str(payee),amount,currency,int(str(payer) in names),
                        str(assertion),'assertion/'+str(assertion)))
            registry=catalog['organization_attributes']['2']['parameters']
            kinds={}; attrs={}
            comparison_complete = complete_home
            previous_work_mem, = pg.execute("SHOW work_mem").fetchone()
            # Keep the full comparison's evidence sorts within the compiler's
            # temporary-file cap without changing the rest of the build.
            pg.execute("SET LOCAL work_mem='128MB'")
            with pg.cursor(name='watch_attributes') as comparison:
                comparison.itersize = 128
                comparison.execute("""SELECT entity_id,entity_name,org_class,jurisdiction,fact,unit,value,population,placement,quartiles,evidence
                FROM api.organization_comparison(%s::uuid[],NULL,NULL,NULL,NULL,NULL)""",(list(names),))
                for entity, group in groupby(comparison, key=lambda row: row[0]):
                    subject = str(entity)
                    profile_rows = []
                    for _,name,kind,jurisdiction,fact,unit,value,n,position,quartiles,e in group:
                        kinds[subject] = kind
                        if kind == 'committee' or jurisdiction or fact == 'shared_infrastructure':
                            local_cash.discard(subject)
                        is_safe = safe(e) if comparison_complete or fact in registry['rows'] else False
                        comparison_complete = comparison_complete and is_safe
                        placement = str(position) if position is not None else None
                        points = [str(v) for v in quartiles] if quartiles else None
                        if comparison_complete:
                            profile_rows.append(dict(entity_id=subject,entity_name=name,org_class=kind,
                                jurisdiction=jurisdiction,fact=fact,unit=unit,value=value,population=str(n),
                                placement=placement,quartiles=points,evidence=e))
                        if fact in registry['rows'] and is_safe:
                            attrs.setdefault(subject,[]).append(dict(fact=fact,unit=unit,value=value,
                                sources=[citation(next(pointers(e)))],population=int(n),jurisdiction=jurisdiction,
                                placement=placement,quartiles=points))
                    if comparison_complete:
                        data = json.dumps(profile_rows,separators=(",",":")).encode()
                        db.execute("INSERT INTO organization_comparison VALUES (?,?)",
                                   (subject,gzip.compress(data,compresslevel=4,mtime=0)))
            if not comparison_complete:
                db.execute("DELETE FROM organization_comparison")
            pg.execute("SELECT set_config('work_mem',%s,true)", (previous_work_mem,))
            # A same-scope percentile is exportable only when its complete
            # measured peer group also passed the filing-rights checks.
            from collections import Counter
            def peer_key(org, row):
                return kinds[org], row['jurisdiction'], row['fact'], row['unit']
            eligible_peers = Counter(peer_key(org,row) for org,items in attrs.items()
                                     for row in items if row['placement'] is not None)
            for org, items in attrs.items():
                for row in items:
                    if row['placement'] is not None and eligible_peers[peer_key(org,row)] != row['population']:
                        row.update(placement=None,quartiles=None,population=0)
            labels = {}
            # Date filters can make an expenditure qualify even when the full edition does not.
            expenditure_sources = list(pg.execute('SELECT source_id FROM api.watch_expenditure_source'))
            for source_id, in expenditure_sources:
                local_cash.difference_update(row[0] for row in db.execute(
                    'SELECT m.org FROM member m JOIN entry e ON e.id=m.entry WHERE e.source=?', (str(source_id),)))
            if pg.execute("SELECT EXISTS (SELECT FROM api.organization_class WHERE org_class='committee')").fetchone()[0] or expenditure_sources:
                for entity, method, unit, value, evidence, count in watch_pattern_rows(pg, catalog):
                    pattern_counts[method] = str(count)
                    entity = str(entity)
                    permitted_label = entity in names and safe(evidence)
                    if not permitted_label:
                        complete_home = False
                    local_cash.discard(entity)
                    if permitted_label:
                        if complete_home:
                            profile_label = dict(entity_id=entity,method=method,unit=unit,observed=value,
                                scope_count=str(count),evidence=list(pointers(evidence)))
                            data = json.dumps(profile_label,separators=(",",":")).encode()
                            db.execute("INSERT INTO organization_mechanisms VALUES (?,?)",
                                       (entity,gzip.compress(data,compresslevel=4,mtime=0)))
                        labels.setdefault(entity, []).append({
                            'method': method, 'unit': unit, 'value': value,
                            'sources': list(dict.fromkeys(citation(pointer) for pointer in pointers(evidence))),
                        })
            if not complete_home:
                db.execute("DELETE FROM organization_mechanisms")
            db.execute("CREATE INDEX organization_mechanism_organization ON organization_mechanisms(id)")
            label_counts = Counter(method for cases in labels.values() for method in {case['method'] for case in cases})
            for cases in labels.values():
                for case in cases:
                    case['scopeCount'] = label_counts[case['method']]
            db.executemany('UPDATE org SET local_cash=1 WHERE id=?', ((id,) for id in sorted(local_cash)))
            db.executemany('UPDATE org SET kind=?,attributes=?,labels=? WHERE id=?',[(kinds.get(id,'organization'),json.dumps(attrs.get(id,[])),json.dumps(labels.get(id,[])),id) for id in names])
        # On these full scans PostgreSQL can merge only on dataset and
        # compare unrelated assertions afterward. Match the complete keys.
        previous_mergejoin, = pg.execute("SHOW enable_mergejoin").fetchone()
        pg.execute("SET LOCAL enable_mergejoin=off")
        compile_filter_options(pg, db)
        compile_filing_clocks(pg, db, permitted)
        compile_funding_tree(pg, db, complete_tree, permitted, safe_assertions, safe_entities,
                             catalog['transfer_diagram']['1']['parameters']['collapseShare'])
        complete_profiles = complete_home and bool(names) and selected == steps.keys()
        if complete_profiles:
            write_profile_diagram(pg, db, safe_assertions, catalog['transfer_diagram']['1']['parameters']['divisions'])
            write_profile_transfer_history(pg, db, permitted)
            write_profile_filing_details(pg, db, permitted, names)
        db.execute("CREATE INDEX profile_transfer_history_payer ON profile_transfer_history(payer)")
        db.execute("CREATE INDEX profile_transfer_history_payee ON profile_transfer_history(payee)")
        db.execute("CREATE INDEX profile_attribute_history_entity ON profile_attribute_history(entity_id)")
        db.execute("CREATE INDEX profile_typed_disclosure_history_entity ON profile_typed_disclosure_history(entity_id)")
        pg.execute("SELECT set_config('enable_mergejoin',%s,true)", (previous_mergejoin,))
        if complete_profiles:
            compile_profile_records(pg, db, names, safe_assertions)
            compile_profile_overviews(pg, db, names, memberships, permitted, safe_entities)
            write_publication_source_context(pg, db)
            compile_profile_receipt_traces(pg, db, names, safe_assertions, permitted)
        db.execute("CREATE TABLE public_entry(page TEXT NOT NULL)")
        if complete_home and names and selected == steps.keys():
            paths = [[steps[first],steps[last]] for first,last in pairs]
            db.execute("INSERT INTO public_entry VALUES (?)", (json.dumps({"chains":paths,"counts":pattern_counts}),))
        compile_contests(pg, db, catalog, permitted, safe_assertions, names, incomplete_receipts)
        db.executescript("""
          CREATE INDEX IF NOT EXISTS entry_record ON entry(record);
          CREATE INDEX entry_order ON entry(updated DESC,source,kind);
          CREATE INDEX entry_category ON entry(category,updated DESC);
          CREATE INDEX geo_scope ON geography(place,role,record);
          CREATE INDEX geo_record ON geography(record,place,role);
          CREATE INDEX entry_members ON member(entry,org);
          ANALYZE;
        """)
        db.commit()
        # Filing coverage has day precision. A month or year alone cannot
        # establish the last day a filing was current.
        days = [clock[:10] for clock in clocks.values() if clock and
                re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}(?:T.*)?', clock)]
        return max(days, default=None)


def build(db=None):
    db=db or database(); base=directory(db);base.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (base/'build.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        with writer(db) as c:
            c.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
            # The reader views can expand to large joins. Bound temporary sort
            # space for the whole writer connection, including nested plans.
            # Allow larger offline sorts on roomy hosts without exhausting a
            # shared volume. PostgreSQL expresses temp_file_limit in KiB.
            temporary_kib = max(1, min(6 * 1024**2, shutil.disk_usage(base).free // (8 * 1024)))
            c.execute("SELECT set_config('temp_file_limit',%s,true)", (str(temporary_kib),))
            c.execute("SET LOCAL max_parallel_workers_per_gather=0")
            c.execute("SET LOCAL work_mem='32MB'")
            c.execute("SET LOCAL jit=off")
            c.execute("SET LOCAL cursor_tuple_fraction=1")
            c.execute("SET LOCAL enable_nestloop=off")
            # The barrier views underestimate both the entity and filing sets.
            # Joining each to its attribute first avoids a cross product of
            # unrelated organizations and documents on a full edition scan.
            c.execute("SET LOCAL join_collapse_limit=1")
            c.execute("SET LOCAL from_collapse_limit=1")
            c.execute('SET LOCAL ROLE em_demo_reader')
            c.execute("SET LOCAL statement_timeout='0'")
            instance,snapshot,time_zone=c.execute("""
                SELECT id::text,pg_current_snapshot()::text,current_setting('TimeZone') FROM api.watch_instance
            """).fetchone()
            pointer=base/'current.json'
            prior=json.loads(pointer.read_text()) if pointer.exists() else None
            compiler = compiler_revision()
            if prior and prior.get('compiler') == compiler and prior.get('time_zone') == time_zone and prior.get('revision'):
                prior_directory = base / (prior['instance'] + '-' + prior['edition'] + '-' + prior['revision'])
                if (prior_directory/'edition.json').is_file() and c.execute(
                    'SELECT api.watch_snapshot_current(%s,%s)', (prior['instance'],prior['snapshot'])
                ).fetchone()[0]:
                    return prior['edition'], False
            edition, = c.execute("SELECT data_version FROM api.data_version WHERE dataset='synthetic'").fetchone()
            staging = Path(tempfile.mkdtemp(dir=base,prefix='.building-'))
            try:
                coverage = write_index(c, staging, edition)
                # Export eligibility can change without changing the published
                # filing bytes. Check the admitted feed content before reusing
                # any files, even when the canonical research edition matches.
                with (staging/'records.sqlite').open('rb') as index:
                    revision = hashlib.sha256(compiler.encode() + hashlib.file_digest(index,'sha256').digest()).hexdigest()
                final = base / (instance + '-' + edition + '-' + revision)
                generated = not final.is_dir()
                if generated:
                    now = datetime.now(timezone.utc)
                    meta = dict(edition=edition, revision=revision, coverage=coverage, day=now.date().isoformat(),
                                updated=now.isoformat().replace('+00:00','Z'))
                    (staging/'edition.json').write_text(json.dumps(meta))
                    subprocess.run(['node','--import','tsx','scripts/render_watch.mjs',str(staging)],cwd=ROOT,check=True)
                    staging.rename(final)
            finally:
                if staging.exists():
                    shutil.rmtree(staging)
            receipt = dict(instance=instance,snapshot=snapshot,edition=edition,revision=revision,
                           compiler=compiler,time_zone=time_zone)
        temp=base/'current.tmp';temp.write_text(json.dumps(receipt));temp.replace(pointer)
        # An open old reader may finish on its prior snapshot. Keep the latest
        # and immediately preceding directory until the next successful build.
        keep={final.name}
        if prior and prior.get('revision'):
            keep.add(prior['instance']+'-'+prior['edition']+'-'+prior['revision'])
        for path in base.iterdir():
            if path.is_dir() and path.name not in keep and re.fullmatch(r'[0-9a-f-]{36}-em1-[0-9a-f]{24}(?:-[0-9a-f]{64})?',path.name):shutil.rmtree(path)
        return edition,generated

if __name__=='__main__':
    edition,changed=build()
    print(edition,'generated' if changed else 'current')
