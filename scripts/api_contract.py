"""Describe the reader-visible PostgreSQL contract without reading record data."""
import json
import os
import subprocess
from collections import defaultdict
from pathlib import Path

from scripts.db import ROOT, writer

MANIFEST = ROOT / "governance/api-v1.json"
READERS = ("em_reader", "em_demo_reader")


def describe(connection):
    # Stable, fully qualified user-defined type names across machines.
    connection.execute("SET LOCAL search_path TO pg_catalog")
    views = defaultdict(list)
    for name, column, field_type in connection.execute("""
        SELECT c.relname, a.attname, format_type(a.atttypid,a.atttypmod)
        FROM pg_class c JOIN pg_attribute a ON a.attrelid=c.oid
        WHERE c.relnamespace='api'::regnamespace AND c.relkind IN ('v','m','r','p','f')
          AND a.attnum>0 AND NOT a.attisdropped
        ORDER BY c.relname COLLATE "C",a.attnum
    """):
        views[name].append(f"{column} {field_type}")

    functions = dict(connection.execute("""
        SELECT proname || '(' || pg_get_function_arguments(oid) || ')',
               pg_get_function_result(oid)
        FROM pg_proc WHERE pronamespace='api'::regnamespace
        ORDER BY 1
    """).fetchall())
    return {"schema": "api", "major": 1, "views": dict(views), "functions": functions}


def incompatible(baseline, actual):
    errors = []
    for name, columns in baseline["views"].items():
        if actual["views"].get(name, [])[:len(columns)] != columns:
            errors.append(f"v1 columns removed, reordered or changed in api.{name}")
    for signature, result in baseline["functions"].items():
        if actual["functions"].get(signature) != result:
            errors.append(f"v1 routine signature changed: api.{signature}")
    return errors


def prior_contract():
    """CI uses the actual PR base or pre-push head; local changes use HEAD."""
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    event = json.loads(Path(event_path).read_text()) if event_path else {}
    base = event.get("pull_request", {}).get("base", {}).get("sha") or event.get("before") or "HEAD"
    if base == "0" * 40:
        return None
    path = MANIFEST.relative_to(ROOT).as_posix()
    present = subprocess.check_output(["git", "ls-tree", "--name-only", base, "--", path], cwd=ROOT)
    if not present.strip():
        return None
    return json.loads(subprocess.check_output(["git", "show", f"{base}:{path}"], cwd=ROOT))


def check_read_grants(connection, reader):
    missing = connection.execute("""
        SELECT c.relname FROM pg_class c WHERE c.relnamespace='api'::regnamespace
          AND c.relkind IN ('v','m','r','p','f')
          AND (NOT has_table_privilege(%s,c.oid,'SELECT') OR
               has_table_privilege(%s,c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES'))
        UNION ALL
        SELECT p.oid::regprocedure::text FROM pg_proc p WHERE p.pronamespace='api'::regnamespace
          AND NOT has_function_privilege(%s,p.oid,'EXECUTE')
    """, (reader,reader,reader)).fetchall()
    grants = connection.execute("""
        SELECT has_schema_privilege(%s,'api','USAGE')
           AND NOT has_schema_privilege(%s,'api','CREATE')
           AND NOT has_schema_privilege(%s,'core','USAGE')
           AND NOT has_schema_privilege(%s,'em_meta','USAGE')
    """, (reader,)*4).fetchone()[0]
    return [name for name, in missing] + ([] if grants else ["schema grants"])


if __name__ == "__main__":
    with writer() as connection:
        print(json.dumps(describe(connection), indent=2, sort_keys=True))
