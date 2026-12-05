"""Read the public release-specific advisory feed for each pinned Python package."""
import json
from urllib.request import urlopen

from scripts.check_licenses import python_pins


def active_ids(release):
    return [record["id"] for record in release["vulnerabilities"] if not record.get("withdrawn")]


def main():
    pins = python_pins()
    findings = []
    for name, version in pins.items():
        with urlopen(f"https://pypi.org/pypi/{name}/{version}/json", timeout=30) as response:
            release = json.load(response)
        if release["info"]["version"] != version:
            raise ValueError(f"Unexpected PyPI version for {name}")
        findings.extend(f"{name} {version}: {issue}" for issue in active_ids(release))
    if findings:
        raise SystemExit("\n".join(findings))
    print(f"PyPI reported no active advisories for {len(pins)} pinned releases")


if __name__ == "__main__":
    main()
