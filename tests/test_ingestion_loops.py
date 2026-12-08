"""Keep new Python database calls out of ingestion loops."""

import ast
from collections import Counter
import unittest

from scripts.db import ROOT


# The reasons for these two existing scopes are in the performance audit.
ALLOWED = {
    ("filing_participants.py", "ingest_synthetic"): 10,
    ("source_terms.py", "mirror"): 1,
}


def loop_owner(call, parents):
    in_loop = False
    child = call
    while (parent := parents.get(child)) is not None:
        if isinstance(parent, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
            return getattr(parent, "name", "<lambda>") if in_loop else None
        if isinstance(parent, (ast.For, ast.AsyncFor, ast.While)):
            in_loop |= child in parent.body or isinstance(parent, ast.While) and child is parent.test
        if isinstance(parent, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            first_iterator = child is parent.generators[0] and call in ast.walk(child.iter)
            in_loop |= not first_iterator
        child = parent
    return "<module>" if in_loop else None


class IngestionLoops(unittest.TestCase):
    def test_database_calls_in_loops_match_audited_exceptions(self):
        found = Counter()
        sites = []
        for path in sorted((ROOT / "ingestion").rglob("*.py")):
            tree = ast.parse(path.read_text(), filename=str(path))
            parents = {child: node for node in ast.walk(tree) for child in ast.iter_child_nodes(node)}
            for call in ast.walk(tree):
                if not isinstance(call, ast.Call) or not isinstance(call.func, ast.Attribute):
                    continue
                if call.func.attr not in {"execute", "executemany", "copy"}:
                    continue
                if call.func.attr == "copy" and not (
                    isinstance(call.func.value, ast.Name) and call.func.value.id == "cursor"
                ):
                    continue
                owner = loop_owner(call, parents)
                if owner:
                    name = path.relative_to(ROOT / "ingestion").as_posix()
                    found[name, owner] += 1
                    sites.append(f"{name}:{call.lineno} ({owner})")
        self.assertEqual(dict(found), ALLOWED, "Database calls in loops: " + ", ".join(sites))
