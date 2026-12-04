"""Enforce the product computation boundary for connector code and dependencies."""

import ast
import json
from pathlib import Path
import re
import sys
import tomllib

from ingestion.source_http import require_publisher_url
from scripts.db import ROOT

POLICY = json.loads((ROOT / "governance/computation.json").read_text())
MODEL = re.compile(
    r"(?:^|[/@_.-])(?:openai|anthropic|bedrock(?:runtime)?|vertexai|generativeai|genai|"
    r"langchain|llama[_-]?index|ollama|huggingface|transformers|sentence[_-]transformers|"
    r"onnxruntime|tensorflow|keras|torch|pytorch|scikit[_-]learn|sklearn|spacy|"
    r"tesseract|pytesseract|easyocr|cohere|litellm)(?:$|[/_.-])",
    re.I,
)
NETWORK_MODULES = {
    "socket",
    "http",
    "httpx",
    "requests",
    "aiohttp",
    "ftplib",
    "websocket",
    "urllib3",
}
NETWORK_STDLIB = {"urllib.request", "urllib3", "urllib.error"}
MODEL_ENDPOINT = re.compile(
    r"(?:api\.(?:openai|anthropic|cohere|mistral|groq)\.com|"
    r"generativelanguage\.googleapis\.com|huggingface\.co|openrouter\.ai|"
    r"/(?:chat/completions|v1/embeddings|api/generate)(?:\b|/))",
    re.I,
)


def check_python(text, path):
    tree = ast.parse(text)
    errors = set()
    aliases = {}
    transport = path == "ingestion/source_http.py"
    for node in ast.walk(tree):
        names = []
        if isinstance(node, ast.Import):
            for item in node.names:
                names.append(item.name)
                aliases[item.asname or item.name.split(".")[0]] = item.name
        elif isinstance(node, ast.ImportFrom):
            names = [node.module or ""]
            for item in node.names:
                target = (node.module or "") + "." + item.name
                names.append(target)
                aliases[item.asname or item.name] = target
        for name in names:
            root = name.split(".")[0]
            if MODEL.search(name):
                errors.add("model or OCR dependency " + name)
            elif root in NETWORK_MODULES or name in NETWORK_STDLIB:
                errors.add("use the registered publisher transport for " + name)
            elif (
                root
                and root not in sys.stdlib_module_names
                and root not in ("ingestion", "scripts", *POLICY["python_packages"])
            ):
                errors.add("unregistered product dependency " + root)
        if (
            isinstance(node, ast.Constant)
            and isinstance(node.value, str)
            and MODEL_ENDPOINT.search(node.value)
        ):
            errors.add("model service endpoint")
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        name = ast.unparse(node.func)
        root, _, tail = name.partition(".")
        resolved = aliases.get(root, root) + ("." + tail if tail else "")
        if resolved in ("__import__", "importlib.import_module"):
            errors.add("dynamic product dependency")
        if (
            resolved.startswith("subprocess.")
            and resolved.split(".")[-1]
            in {
                "run",
                "Popen",
                "call",
                "check_call",
                "check_output",
                "getoutput",
                "getstatusoutput",
            }
            and not transport
        ):
            errors.add("unregistered connector process")
        if resolved in ("os.system", "os.popen") or resolved.startswith(
            "asyncio.create_subprocess"
        ):
            errors.add("unregistered connector process")
    return sorted(errors)


def requirements(root):
    for directory in (root, root / "ingestion"):
        for path in directory.glob("requirements*.txt"):
            for line in path.read_text().splitlines():
                if line.strip() and not line.lstrip().startswith("#"):
                    yield path, line
    for path in [root / "pyproject.toml", root / "ingestion/pyproject.toml"]:
        if path.exists():
            project = tomllib.loads(path.read_text()).get("project", {})
            for line in project.get("dependencies", []):
                yield path, line


def main():
    errors = []
    for path in (ROOT / "ingestion").rglob("*.py"):
        name = path.relative_to(ROOT).as_posix()
        errors.extend(
            f"{name}: {error}" for error in check_python(path.read_text(), name)
        )
    for path, line in requirements(ROOT):
        package = re.split(r"[\s<>=!~;\[]", line.strip(), maxsplit=1)[0].lower()
        allowed = POLICY["python_check_packages"] if path == ROOT / "requirements-checks.txt" else POLICY["python_packages"]
        if MODEL.search(package) or package not in allowed:
            errors.append(f"{path.name}: unregistered product dependency {package}")
    for method in POLICY["methods"]:
        if (
            not method["version"]
            or not method["rule"]
            or not (ROOT / method["owner"]).is_file()
        ):
            errors.append("invalid method record " + method["id"])
    manifests = json.loads((ROOT / "ingestion/manifests.json").read_text())
    transfers = json.loads((ROOT / "ingestion/fec_transfers_manifest.json").read_text())
    urls = [record["url"] for record in manifests.values()]
    urls += [
        record["url"]
        for record in transfers.values()
        if isinstance(record, dict) and "url" in record
    ]
    for record in manifests.values():
        terms = json.loads((ROOT / "ingestion" / record["terms_manifest"]).read_text())
        urls += [
            doc["terms_url"] for doc in [terms, *terms.get("additional_documents", [])]
        ]
    for url in urls:
        try:
            require_publisher_url(url)
        except ValueError as error:
            errors.append(str(error) + ": " + url)
    if errors:
        sys.exit("\n".join(errors))
    print("Connector methods, dependencies and publisher endpoints verified.")


if __name__ == "__main__":
    main()
