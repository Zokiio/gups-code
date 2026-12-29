import hashlib
import io
import json
import tarfile
import unittest
from unittest.mock import patch

from sdk import changes, download

VERSION = "0.1.1-nightly.20261229.92"


def archive(extra=None, version=VERSION):
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w:gz") as package:
        for name, body in {
            "package/package.json": json.dumps({"name": "@gups/sdk", "version": version,
                                                "exports": {".": "./src/index.ts"}}).encode(),
            "package/src/index.ts": b"export {}",
            **(extra or {}),
        }.items():
            info = tarfile.TarInfo(name)
            if body is None:
                info.type = tarfile.SYMTYPE
                info.linkname = "../../README.md"
            else:
                info.size = len(body)
            package.addfile(info, io.BytesIO(body))
    return data.getvalue()


class TestSDK(unittest.TestCase):
    def fetch(self, data, digest=None):
        sums = f"{digest or hashlib.sha256(data).hexdigest()}  gups-sdk.tgz\n"
        with patch("sdk.read", side_effect=[sums.encode(), data]):
            return download(VERSION)

    def test_only_changed_sdk_files_are_committed(self):
        files = self.fetch(archive())
        old = {"src/obsolete.ts": b"old", "src/index.ts": b"export {}"}
        delta = changes(old, files)
        self.assertEqual([x["path"] for x in delta["additions"]], ["packages/gups-sdk/package.json"])
        self.assertEqual(delta["deletions"], [{"path": "packages/gups-sdk/src/obsolete.ts"}])
        self.assertEqual(changes(files, files), {"additions": [], "deletions": []})

    def test_older_release_without_an_sdk(self):
        with patch("sdk.read", return_value=b"other files\n"):
            self.assertIsNone(download(VERSION))

    def test_invalid_archive_cannot_change_the_repository(self):
        with self.assertRaises(ValueError):
            self.fetch(archive(), "a" * 64)
        for data in (archive(version="0.0.1"), archive({"package/src/index.ts": None}),
                     archive({"package/../../README.md": b"bad"}), archive({"package/.github/workflows/test.yml": b"bad"}),
                     archive({"/absolute": b"bad"})):
            with self.assertRaises(ValueError):
                self.fetch(data)
