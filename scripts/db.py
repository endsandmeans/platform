"""Session 1 local entry points. Native connections use libpq environment variables."""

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


def psql(statement, db=None, *, interactive=False, check=True):
    args = ["psql", "-X", "-v", "ON_ERROR_STOP=1", "-d", db or database()]
    if compose():
        args = ["docker", "compose", "exec", *([] if interactive else ["-T"]),
                "db", *args, "-U", "postgres"]
    if interactive:
        return subprocess.run([*args, "-c", statement, "-f", "-"], cwd=ROOT, check=check)
    input_args = {"input":statement} if isinstance(statement,str) else {"stdin":statement}
    result = subprocess.run([*args, "-Aqt"], **input_args, text=True,
                            capture_output=True, cwd=ROOT)
    if check and result.returncode:
        raise RuntimeError(result.stderr.strip())
    return result


def migrate(db=None):
    files = sorted((ROOT / "migrations").glob("[0-9]*.sql"))
    steps = ["""BEGIN;
SELECT pg_advisory_xact_lock(21873001);
CREATE SCHEMA IF NOT EXISTS em_meta;
CREATE TABLE IF NOT EXISTS em_meta.migration (
    name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz DEFAULT now()
);"""]
    # The ledger and DDL share one transaction and one connection.
    for file in files:
        name = file.name
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        if not all(c.isalnum() or c in "._-" for c in name):
            raise ValueError(f"Invalid migration name: {name}")
        steps.append(f"""
DO $$ BEGIN
    IF EXISTS (SELECT FROM em_meta.migration WHERE name='{name}' AND sha256<>'{digest}') THEN
        RAISE EXCEPTION 'Checksum mismatch for {name}';
    END IF;
END $$;
SELECT NOT EXISTS (SELECT FROM em_meta.migration WHERE name='{name}') AS pending \\gset
\\if :pending
{file.read_text()}
INSERT INTO em_meta.migration(name, sha256) VALUES ('{name}', '{digest}');
\\endif""")
    # Install the project's canonical copy in the same transaction as its SQL readers.
    templates = (ROOT / "apps/web/ui/claim-templates.json").read_bytes().hex()
    steps.append(f"SELECT core.install_claim_templates(convert_from(decode('{templates}','hex'),'UTF8')::jsonb);")
    psql("\n".join([*steps, "COMMIT;"]), db)
    from ingestion.source_terms import mirror
    mirror(db)
    if psql("SELECT EXISTS (SELECT FROM core.entity WHERE dataset='synthetic')",db).stdout.strip()=="t":
        psql((DEMO_SQL.parent / "entity_register.sql").read_text(), db)
    load_demo_supplements(db)


def load_demo_supplements(db):
    for name in ("declared_campaigns.sql", "stated_objectives.sql", "recorded_outcomes.sql"):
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


def serve(mode, command="dev"):
    data = json.loads((ROOT / ".local" / f"{mode}-login.json").read_text())
    # The web process receives only its own database credential.
    env = {k: os.environ[k] for k in ("PATH", "HOME", "TMPDIR", "LANG", "PORT", "CI") if k in os.environ}
    env.update(PGUSER=data["user"], PGPASSWORD=data["password"], PGDATABASE=database(),
               PGHOST="127.0.0.1" if compose() else os.environ.get("PGHOST", "localhost"),
               PGPORT=os.environ.get("EM_DB_PORT","55432") if compose() else os.environ.get("PGPORT","5432"),
               EM_MODE=mode, EM_LOCAL_SAMPLE_CONTEXT="loopback", NEXT_TELEMETRY_DISABLED="1")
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
        load_demo()
        serve("demo")
    else:
        sys.exit("Expected setup, explore or demo")
