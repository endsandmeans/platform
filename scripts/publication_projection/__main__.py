"""Run the opt-in prototype with the same fixture and HTTP budgets as test-volume."""

import time

from psycopg import sql

from scripts.db import writer
from scripts.volume import cleanup, measure, owned_database, prepare
from .prototype import VIEWS, install, refresh, storage
from .volume_controls import test_withdrawal, verify_reader_links


def run():
    prepare()
    try:
        db = owned_database()
        start = time.monotonic()
        install(db)
        refresh(db)
        with writer(db) as conn:
            # Finish maintenance of the newly built indexes before timing HTTP.
            conn.autocommit = True
            for name in VIEWS:
                conn.execute(sql.SQL("VACUUM (ANALYZE) {}").format(sql.Identifier("publication", name)))
        tables, indexes = storage(db)
        print(f"Projection install and refresh: {time.monotonic()-start:.2f}s; "
              f"{tables} table bytes, {indexes} index bytes", flush=True)
        within_budget = measure(verify_reader=verify_reader_links)
        test_withdrawal(db)
        return within_budget
    finally:
        cleanup()


if __name__ == "__main__":
    raise SystemExit(0 if run() else 1)
