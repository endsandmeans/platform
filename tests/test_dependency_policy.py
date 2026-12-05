import unittest
from importlib.metadata import distribution
from unittest.mock import patch

from scripts.check_advisories import active_ids
from scripts.check_licenses import POLICY, admitted, check_hypothesis_wheel, check_bundle_version, check_npm, require_license


class DependencyPolicyTests(unittest.TestCase):
    def test_spdx_alternatives_and_unknowns(self):
        self.assertTrue(admitted("library", "(GPL-2.0-only OR MIT) AND ISC"))
        for expression in (None, "", "UNLICENSED", "EPL-2.0", "MIT AND GPL-2.0-only",
                           "MIT OR made-up-license", "GPL-2.0-only WITH Classpath-exception-2.0"):
            with self.subTest(expression=expression):
                self.assertFalse(admitted("library", expression))
        self.assertTrue(admitted("caniuse-lite", "CC-BY-4.0"))
        self.assertFalse(admitted("library", "CC-BY-4.0"))

    def test_indirect_and_bundled_licenses(self):
        lock = {"node_modules/example/node_modules/nested": {
            "license": None, "version": "1.0.0", "integrity": "sha512-fixture"}}
        with self.assertRaisesRegex(ValueError, "nested"):
            check_npm(lock)
        with self.assertRaisesRegex(ValueError, "embedded"):
            check_bundle_version("@img/sharp-libvips-linux-x64", "99.0.0")
        with self.assertRaisesRegex(ValueError, "unreviewed"):
            require_license("foreign-renderer", "EPL-2.0", "image-library")

    def test_hypothesis_requires_the_reviewed_binary_and_notice(self):
        pkg = distribution("hypothesis")
        check_hypothesis_wheel(pkg)
        with patch.dict(POLICY["hypothesis_wheels"], extension_sha256={}):
            with self.assertRaisesRegex(ValueError, "native module"):
                check_hypothesis_wheel(pkg)
        with patch.dict(POLICY["hypothesis_wheels"], notice_sha256="unknown"):
            with self.assertRaisesRegex(ValueError, "notice"):
                check_hypothesis_wheel(pkg)

    def test_only_active_advisories_reported(self):
        self.assertEqual(active_ids({"vulnerabilities": [
            {"id": "SYNTHETIC-1", "withdrawn": None}, {"id": "SYNTHETIC-2", "withdrawn": "2025-01-01"}
        ]}), ["SYNTHETIC-1"])
        with self.assertRaises(KeyError):
            active_ids({})
