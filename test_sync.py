import hashlib
import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

from sync import ROOT, notes, render, should_update

BUILD = "0.1.1-nightly.20261212.57"
DMG = f"Gups.Code.Nightly._{BUILD}_aarch64.dmg"


class TestRelease(unittest.TestCase):
    def render(self, status="Accepted", digest="a" * 64, dmg=DMG, tamper=False):
        receipt = f"{dmg}\trequest-id\t{status}\n".encode()
        checksum = hashlib.sha256(receipt).hexdigest()
        sums = f"{digest}  {dmg}\n{checksum}  NOTARIZATION\n"
        return render("nightly", BUILD, sums, receipt + (b"!" if tamper else b""))

    def test_release(self):
        cask = self.render()
        self.assertIn(DMG, cask.replace("#{version}", BUILD))
        self.assertFalse(should_update(cask, BUILD))
        self.assertTrue(should_update(cask, "0.1.1-nightly.20261212.100"))
        self.assertFalse(should_update(cask, "0.1.1-nightly.20261211.999"))

    def test_reject_unverified_builds(self):
        for kwargs in (dict(status="Rejected"), dict(digest="abc"),
                       dict(dmg="other.dmg"), dict(tamper=True)):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                self.render(**kwargs)

    def test_reject_invalid_version(self):
        with self.assertRaises(ValueError):
            render("nightly", "../../bad", "", b"")

    def test_release_notes_use_only_the_checked_summary_for_this_version(self):
        base = f"{ROOT}/nightly/{BUILD}"
        summary = "Choose providers on each machine.\n".encode()
        downloads = f"{'a' * 64}  {DMG}\n"
        sums = downloads + f"{hashlib.sha256(summary).hexdigest()}  release-notes.md\n"
        for manifest, body in [(sums, summary), (downloads, None)]:
            files = {f"{base}/SHA256SUMS": manifest.encode()}
            if body is not None:
                files[f"{base}/release-notes.md"] = body
            with patch("sync.read", side_effect=files.__getitem__), redirect_stdout(io.StringIO()) as out:
                notes("nightly", BUILD)
            self.assertEqual(out.getvalue().startswith(summary.decode()), body is not None)
            self.assertIn(f"]({base}/SHA256SUMS)", out.getvalue())
            self.assertIn(f"]({base}/{DMG})", out.getvalue())
        with patch("sync.read", side_effect=[sums.encode(), b"wrong release"]), self.assertRaises(ValueError):
            notes("nightly", BUILD)


if __name__ == "__main__":
    unittest.main()
