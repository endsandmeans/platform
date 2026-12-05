"""Stream typed input into a transaction-local stage and apply checked-in SQL."""

from psycopg.types.json import Jsonb


def copy_batch(connection, groups, sql_file):
    with connection.cursor() as cursor:
        cursor.execute(
            "CREATE TEMP TABLE import_stage(section text, data jsonb) ON COMMIT DROP"
        )
        with cursor.copy("COPY import_stage(section,data) FROM STDIN") as incoming:
            for section, rows in groups.items():
                for row in rows:
                    incoming.write_row((section, Jsonb(row)))
        cursor.execute(sql_file.read_text())
