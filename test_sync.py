import hashlib
import unittest

from sync import render, should_update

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


if __name__ == "__main__":
    unittest.main()
