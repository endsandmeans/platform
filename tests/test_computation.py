from pathlib import Path
from subprocess import CompletedProcess
import unittest
from unittest.mock import patch

from ingestion import source_http
from scripts.check_computation import check_python


class ComputationBoundary(unittest.TestCase):
    def test_connector_imports_calls_and_endpoints(self):
        path = "ingestion/fixture.py"
        for code in [
            "from openai import OpenAI",
            "import torch",
            "from sklearn import svm",
            "import urllib.request as web",
            "from urllib import request",
            "from subprocess import run as execute\nexecute(['program'])",
            "endpoint='https://api.anthropic.com/v1/messages'",
            "import pytesseract",
        ]:
            with self.subTest(code=code):
                self.assertTrue(check_python(code, path))
        self.assertFalse(
            check_python("from decimal import Decimal\nvalue=Decimal('1.10')", path)
        )

    def test_registry_checks_every_hop(self):
        entry = "https://www.fec.gov/files/bulk-downloads/2018/cm18.zip"
        source_http.require_publisher_url(entry)
        redirect = "https://unregistered.invalid/model"
        with patch.object(
            source_http.subprocess,
            "run",
            return_value=CompletedProcess([], 0, "302\n" + redirect),
        ) as run:
            with self.assertRaisesRegex(ValueError, "Unregistered publisher"):
                source_http.download(entry, Path("unused"))
            self.assertEqual(run.call_count, 1)
        for url in [
            redirect,
            entry.replace("https:", "http:"),
            "https://raw.githubusercontent.com/unregistered/model/main/data",
            "https://www.fec.gov:444/files/bulk-downloads/x",
        ]:
            with self.assertRaisesRegex(ValueError, "Unregistered publisher"):
                source_http.require_publisher_url(url)
