"""COPY incoming rows as CSV-quoted JSON values. Only checked-in SQL is executable."""

import csv
import json
import tempfile

from scripts.db import ROOT, psql


def copy_batch(groups, sql_file, db=None):
    scratch = ROOT / ".scratch" / "ingestion"
    scratch.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryFile(
        mode="w+", encoding="utf-8", newline="", dir=scratch
    ) as stream:
        stream.write(
            "BEGIN;\nCREATE TEMP TABLE import_stage(section text, data jsonb) ON COMMIT DROP;\n"
        )
        stream.write("COPY import_stage(section,data) FROM STDIN WITH (FORMAT csv);\n")
        writer = csv.writer(stream, quoting=csv.QUOTE_ALL, lineterminator="\n")
        for section, rows in groups.items():
            for row in rows:
                writer.writerow(
                    (
                        section,
                        json.dumps(
                            row,
                            ensure_ascii=False,
                            allow_nan=False,
                            separators=(",", ":"),
                        ),
                    )
                )
        stream.write("\\.\n")
        stream.write(sql_file.read_text())
        stream.write("\nCOMMIT;\n")
        stream.seek(0)
        psql(stream, db)
