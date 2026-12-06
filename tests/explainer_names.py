"""Check editorial copy against local official names without exposing the names."""
import json
import re
from scripts.db import ROOT, writer


def check_explainer_names(db=None):
    registry = json.loads((ROOT / "apps/web/ui/mechanism-explainers.json").read_text())
    def words(text):
        return " " + " ".join(re.findall(r"[^\W_]+", text.casefold())) + " "
    copy = [words(text) for edition in registry["editions"].values() for article in edition["articles"].values()
            for text in [article["title"], *(p["text"] for p in article["paragraphs"])]]
    with writer(db) as connection:
        names = connection.execute("""
            SELECT name FROM core.entity WHERE dataset='public_record'
            UNION SELECT name FROM core.alias WHERE dataset='public_record'
            UNION SELECT value FROM core.entity_attribute
                  WHERE dataset='public_record' AND attribute IN ('name','alias')
        """)
        for (name,) in names:
            needle = words(name)
            if needle.strip() and any(needle in passage for passage in copy):
                raise AssertionError("An official entity name occurs in the explainer catalog")
