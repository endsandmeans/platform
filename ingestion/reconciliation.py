"""Read independent file controls without retaining extra publisher fields."""
import csv
from dataclasses import dataclass
import zipfile


@dataclass
class ParsedRows:
    count: int = 0

    def observe(self, rows):
        for row in rows:
            self.count += 1
            yield row


def publisher_row_count(path, member=None):
    if member:
        with zipfile.ZipFile(path) as archive, archive.open(member) as rows:
            return sum(1 for _ in rows)
    with path.open(encoding="utf-8-sig", newline="") as source:
        rows = csv.reader(source)
        next(rows)
        return sum(1 for row in rows if row)


def mismatched_controls(connection, source, edition):
    return [row[0] for row in connection.execute("""
        SELECT DISTINCT c.control FROM core.import_run i JOIN core.import_assessment a
          ON (a.dataset,a.id)=(i.dataset,i.assessment_id)
        JOIN core.import_control c ON (c.dataset,c.assessment_id)=(a.dataset,a.id)
        WHERE i.dataset='public_record' AND i.source=%s AND a.edition=%s AND c.status='mismatch'
        ORDER BY c.control
    """, (source, edition))]


def require_matched_controls(failures):
    # Called after the writer transaction commits so readers can see the flag.
    if failures:
        raise ValueError("Import retained with unreconciled publisher controls: " + ", ".join(failures))
