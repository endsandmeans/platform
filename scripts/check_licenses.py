"""Check the full npm lock and active pinned Python dependency closure."""
import hashlib
import json
import re
from fnmatch import fnmatchcase
from importlib.metadata import distribution
from pathlib import Path

from license_expression import AND, OR, ExpressionError, LicenseSymbol, get_spdx_licensing
from packaging.requirements import Requirement
from packaging.utils import canonicalize_name

ROOT = Path(__file__).resolve().parents[1]
POLICY = json.loads((ROOT / "governance/dependency-licenses.json").read_text())
SPDX = get_spdx_licensing()


def admitted(name, expression):
    allowed = set(POLICY["admitted"]) | set(POLICY["scoped"].get(name, []))

    def accepts(node):
        if isinstance(node, AND):
            return all(accepts(child) for child in node.args)
        if isinstance(node, OR):
            return any(accepts(child) for child in node.args)
        return isinstance(node, LicenseSymbol) and node.key in allowed

    try:
        return bool(expression) and accepts(SPDX.parse(expression, validate=True, strict=True))
    except (ExpressionError, ValueError):
        return False


def require_license(name, expression, scope=None):
    if not admitted(scope or name, expression):
        raise ValueError(f"{name}: unreviewed license {expression!r}")


def check_bundle_version(name, version):
    for pattern, reviewed in POLICY["bundled_versions"].items():
        if fnmatchcase(name, pattern) and version != reviewed:
            raise ValueError(f"{name} {version}: review embedded software before updating {reviewed}")


def python_pins():
    pins = {}
    for path in (ROOT / "requirements.txt", ROOT / "requirements-checks.txt"):
        for line in path.read_text().splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            req = Requirement(line)
            spec, = req.specifier
            if spec.operator != "==" or "*" in spec.version:
                raise ValueError(f"{path.name}: exact pin required for {req.name}")
            name = canonicalize_name(req.name)
            if name in pins:
                raise ValueError(f"duplicate Python pin: {name}")
            pins[name] = spec.version
    return pins


def check_hypothesis_wheel(pkg):
    policy = POLICY["hypothesis_wheels"]
    files = list(pkg.files or [])
    native = [f for f in files if f.suffix in {".so", ".dll", ".pyd", ".dylib", ".wasm"}]
    if len(native) != 1 or native[0].parent != Path("hypothesis") or not native[0].name.startswith("_native."):
        raise ValueError("Unexpected Hypothesis native module inventory")
    digest = hashlib.sha256(pkg.locate_file(native[0]).read_bytes()).hexdigest()
    if digest not in policy["extension_sha256"].values():
        raise ValueError("Unreviewed Hypothesis native module")
    notice = pkg.read_text("licenses/LICENSE.txt")
    if not notice or hashlib.sha256(notice.encode()).hexdigest() != policy["notice_sha256"]:
        raise ValueError("Unreviewed Hypothesis license notice")


def check_python(pins):
    for name, version in pins.items():
        pkg = distribution(name)
        if pkg.version != version:
            raise ValueError(f"{name}: installed {pkg.version}, expected {version}")
        expression = pkg.metadata.get("License-Expression") or pkg.metadata.get("License")
        if name == "sortedcontainers" and expression == "Apache 2.0":
            notice = pkg.read_text("LICENSE") or ""
            if hashlib.sha256(notice.encode()).hexdigest() != POLICY["sortedcontainers_notice_sha256"]:
                raise ValueError("Review the sortedcontainers license notice before updating")
            expression = "Apache-2.0"
        if name == "hypothesis":
            check_hypothesis_wheel(pkg)
        require_license(name, expression)
        check_bundle_version(name, version)
        for raw in pkg.requires or []:
            req = Requirement(raw)
            if req.marker and not req.marker.evaluate():
                continue
            dep = canonicalize_name(req.name)
            if dep not in pins or pins[dep] not in req.specifier:
                raise ValueError(f"{name}: missing or incompatible pin for {req}")
        if name == "psycopg-binary":
            bundled = [p for p in pkg.files or [] if {".dylibs", "psycopg_binary.libs"} & set(p.parts)]
            if not bundled:
                raise ValueError("database wheel has no reviewed native library directory")
            for path in bundled:
                key = re.split(r"[.-]", path.name, maxsplit=1)[0]
                if key not in POLICY["database_libraries"]:
                    raise ValueError(f"{name}: unreviewed embedded library {key}")


def check_npm(packages):
    for location, entry in packages.items():
        if not location:
            if entry.get("license") != POLICY["project"]:
                raise ValueError("root project license changed")
            continue
        name = location.rsplit("node_modules/", 1)[-1]
        if not entry.get("integrity"):
            raise ValueError(f"{location}: missing locked package integrity")
        check_bundle_version(name, entry["version"])
        require_license(name, entry.get("license"))


def inspect_installed_bundles():
    modules = ROOT / "node_modules"
    manifests = list(modules.glob("@img/sharp-*/versions.json"))
    notices = list(modules.glob("@next/safe-image-optimization-*/THIRD-PARTY-NOTICES.txt"))
    if not manifests or not notices:
        raise ValueError("install npm dependencies including platform packages before checking")
    for path in manifests:
        for name in json.loads(path.read_text()):
            require_license(name, POLICY["image_libraries"].get(name), "image-library")
    for path in notices:
        expressions = re.findall(r"^License: (.+)$", path.read_text(), flags=re.MULTILINE)
        if not expressions:
            raise ValueError(f"missing embedded license declarations in {path}")
        for expression in expressions:
            require_license(path.parent.name, expression, "image-worker-notice")


def main():
    packages = json.loads((ROOT / "package-lock.json").read_text())["packages"]
    pins = python_pins()
    check_npm(packages)
    check_python(pins)
    inspect_installed_bundles()
    print(f"License gate passed for {len(packages)-1} locked npm entries, {len(pins)} Python pins and reviewed embedded libraries")


if __name__ == "__main__":
    main()
