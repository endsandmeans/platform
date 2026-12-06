"""Session 1 local entry points. Native connections use libpq environment variables."""

from contextlib import contextmanager
from functools import lru_cache
import hashlib
import json
import re
import os
from pathlib import Path
import secrets
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
if __name__ == "__main__" and not __package__:
    sys.path.insert(0, str(ROOT))

DEMO_SQL = ROOT / "tests/fixtures/synthetic.sql"


def compose():
    backend = os.environ.get("EM_DB_BACKEND", "compose")
    if backend not in {"compose", "native"}:
        raise ValueError("DB must be compose or native")
    return backend == "compose"


def start():
    if compose():
        env = ROOT / ".env"
        if not env.exists() and not os.environ.get("POSTGRES_PASSWORD"):
            try:
                fd = os.open(env, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            except FileExistsError:
                pass
            else:
                with os.fdopen(fd, "w") as file:
                    file.write(f"POSTGRES_PASSWORD={secrets.token_urlsafe(32)}\n")
        subprocess.run(["docker", "compose", "up", "-d", "--wait", "db"],
                       cwd=ROOT, check=True)


def database():
    return os.environ.get("PGDATABASE", "endsmeans")


@lru_cache(maxsize=1)
def compose_connection():
    # Let Compose resolve its .env and port overrides. Keep credentials in memory.
    config = subprocess.run(
        ["docker", "compose", "config", "--format", "json", "db"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    service = json.loads(config.stdout)["services"]["db"]
    port = next(
        (
            p
            for p in service["ports"]
            if str(p["target"]) == "5432" and p.get("host_ip") == "127.0.0.1"
        ),
        None,
    )
    if port is None:
        raise RuntimeError(
            "Compose must publish PostgreSQL on the configured loopback port"
        )
    return dict(
        host="127.0.0.1",
        port=port["published"],
        user="postgres",
        password=service["environment"]["POSTGRES_PASSWORD"],
    )


@contextmanager
def writer(db=None):
    import psycopg

    options = compose_connection() if compose() else {}
    try:
        with psycopg.connect(dbname=db or database(), **options) as connection:
            yield connection
    except psycopg.Error as error:
        raise RuntimeError(str(error)) from error


def psql(statement, db=None, *, interactive=False, check=True):
    args = ["psql", "-X", "-v", "ON_ERROR_STOP=1", "-d", db or database()]
    if compose():
        args = ["docker", "compose", "exec", *([] if interactive else ["-T"]),
                "db", *args, "-U", "postgres"]
    if interactive:
        return subprocess.run([*args, "-c", statement, "-f", "-"], cwd=ROOT, check=check)
    result = subprocess.run([*args, "-Aqt"], input=statement, text=True, capture_output=True, cwd=ROOT)
    if check and result.returncode:
        raise RuntimeError(result.stderr.strip())
    return result


def migrate(db=None):
    from psycopg.types.json import Jsonb

    files = sorted((ROOT / "migrations").glob("[0-9]*.sql"))
    with writer(db) as connection:
        connection.execute("SELECT pg_advisory_xact_lock(21873001)")
        connection.execute(
            """CREATE SCHEMA IF NOT EXISTS em_meta;
            CREATE TABLE IF NOT EXISTS em_meta.migration (
                name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz DEFAULT now()
            )"""
        )
        applied = dict(
            connection.execute("SELECT name,sha256 FROM em_meta.migration").fetchall()
        )
        missing = applied.keys() - {file.name for file in files}
        if missing:
            raise RuntimeError(
                "Applied migration missing: " + ", ".join(sorted(missing))
            )
        for file in files:
            contents = file.read_bytes()
            digest = hashlib.sha256(contents).hexdigest()
            if file.name in applied:
                if applied[file.name] != digest:
                    raise RuntimeError("Checksum mismatch for " + file.name)
                continue
            connection.execute(contents.decode("utf-8"))
            connection.execute(
                "INSERT INTO em_meta.migration(name,sha256) VALUES (%s,%s)",
                (file.name, digest),
            )
        templates = json.loads((ROOT / "apps/web/ui/claim-templates.json").read_text())
        chain = templates.pop("public_chain_v1")
        connection.execute("INSERT INTO core.public_chain_template VALUES (1,%s) ON CONFLICT DO NOTHING", (Jsonb(chain),))
        if connection.execute("SELECT contents FROM core.public_chain_template WHERE version=1").fetchone()[0] != chain:
            raise ValueError("Chain template changed without a new version")
        connection.execute(
            "SELECT core.install_claim_templates(%s)", (Jsonb(templates),)
        )
        metrics = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
        connection.execute("SELECT core.install_metric_definitions(%s)", (Jsonb(metrics),))
    from ingestion.source_terms import mirror

    mirror(db)
    if (
        psql(
            """SELECT EXISTS (SELECT FROM core.source_record WHERE dataset='synthetic'
               AND publisher='Fixture register' AND source_key='ledger' AND version=1
               AND id='00000000-0000-0000-0000-000000000065')""", db
        ).stdout.strip()
        == "t"
    ):
        psql((DEMO_SQL.parent / "entity_register.sql").read_text(), db)
        load_demo_supplements(db)


def load_demo_supplements(db):
    for name in ("declared_campaigns.sql", "stated_objectives.sql", "recorded_outcomes.sql", "institutional_capacity.sql", "diagram_transfers.sql", "organization_registration.sql", "disclosure_clocks.sql", "filing_participants.sql", "race_filings.sql", "focus_codes.sql", "contest_spending.sql"):
        psql((DEMO_SQL.parent / name).read_text(), db)


def load_demo(db=None):
    psql((DEMO_SQL.parent / "entity_register.sql").read_text(), db)
    psql(DEMO_SQL.read_text(), db)
    load_demo_supplements(db)


def login(mode):
    """Create a checkout-specific, least-privilege login in a dedicated local cluster."""
    directory = ROOT / ".local"
    directory.mkdir(mode=0o700, exist_ok=True)
    path = directory / f"{mode}-login.json"
    if not path.exists():
        data = {"user": f"em_{mode}_{secrets.token_hex(6)}", "password": secrets.token_hex(32)}
        with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as f:
            json.dump(data, f)
    data = json.loads(path.read_text())
    user, password = data["user"], data["password"]
    if not re.fullmatch(r"em_(public|demo)_[0-9a-f]{12}", user) or not re.fullmatch(r"[0-9a-f]{64}", password):
        raise ValueError("Invalid local login file")
    role = "em_reader" if mode == "public" else "em_demo_reader"
    psql(f"""BEGIN;
SELECT pg_advisory_xact_lock(21873004);
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='{user}') THEN
        CREATE ROLE {user} LOGIN PASSWORD '{password}' IN ROLE {role};
        ALTER ROLE {user} SET default_transaction_read_only=on;
        ALTER ROLE {user} SET statement_timeout='5s';
    END IF;
END $$;
COMMIT;""")
    if mode=="public":
        psql(f"GRANT em_local_samples_reader TO {user}")
    return data


def reader_environment(mode):
    data = json.loads((ROOT / ".local" / f"{mode}-login.json").read_text())
    # The web process receives only its own database credential.
    env = {k: os.environ[k] for k in ("PATH", "HOME", "TMPDIR", "LANG", "PORT", "CI") if k in os.environ}
    env.update(PGUSER=data["user"], PGPASSWORD=data["password"], PGDATABASE=database(),
               PGHOST="127.0.0.1" if compose() else os.environ.get("PGHOST", "localhost"),
               PGPORT=os.environ.get("EM_DB_PORT","55432") if compose() else os.environ.get("PGPORT","5432"),
               EM_MODE=mode, EM_LOCAL_SAMPLE_CONTEXT="loopback", NEXT_TELEMETRY_DISABLED="1")
    if mode == "demo":
        from scripts.build_watch import compiler_revision, directory
        env["EM_WATCH_COMPILER"] = compiler_revision()
        env["EM_WATCH_DIRECTORY"] = str(directory(database()))
    return env


def serve(mode, command="dev"):
    env = reader_environment(mode)
    os.chdir(ROOT)
    os.execvpe("npm", ["npm","run",command],env)


if __name__ == "__main__":
    action = sys.argv[1]
    if action == "setup":
        start()
        migrate()
        login("public")
        login("demo")
    elif action == "web":
        serve("public")
    elif action == "explore":
        psql("SET SESSION AUTHORIZATION em_reader", interactive=True)
    elif action == "demo":
        from scripts.build_watch import build
        load_demo()
        build()
        serve("demo")
    else:
        sys.exit("Expected setup, explore or demo")
