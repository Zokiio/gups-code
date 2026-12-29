import hashlib
import io
import json
from contextlib import redirect_stdout
from pathlib import Path
import subprocess
import tarfile
import tempfile
import tomllib
import unittest
from unittest.mock import patch

import native
import sdk


class TestNativeSDKs(unittest.TestCase):
    def setUp(self):
        self.contract = {f"src/generated/{file}": (sdk.SDK / "src/generated" / file).read_bytes()
                         for file in ("schema.json", "version.ts")}

    def test_checked_in_clients_match_the_contract(self):
        version = json.loads((sdk.SDK / "package.json").read_text())["version"]
        for path, data in native.generate(self.contract, version).items():
            self.assertEqual(path.read_bytes(), data, f"Run python3 -B native.py to regenerate {path}")

    def test_release_uses_incoming_schema_and_version_for_both_clients(self):
        version = "1.0.0-nightly.20300101.1"
        paths = subprocess.check_output(["git", "ls-files", "-z", "--", sdk.SDK]).decode()
        files = {str(Path(f).relative_to(sdk.SDK)): Path(f).read_bytes() for f in paths.split("\0") if f}
        manifest = json.loads(files["package.json"])
        manifest["version"] = version
        files["package.json"] = json.dumps(manifest).encode()
        key = "src/generated/schema.json"
        schema = json.loads(files[key])
        schema["definitions"]["Project"]["properties"]["new_field"] = {"type": "boolean"}
        files[key] = json.dumps(schema).encode()
        with patch("sdk.download", return_value=files), patch.dict("os.environ", {
            "GITHUB_REPOSITORY": "owner/repo", "GITHUB_SHA": "a" * 40,
        }), redirect_stdout(io.StringIO()) as output, tempfile.TemporaryDirectory() as tmp:
            sdk.main(version)
            changes = json.loads(output.getvalue())["variables"]["input"]["fileChanges"]
            paths = {f["path"] for f in changes["additions"]}
            self.assertEqual(paths, {str(native.GO / "wire.go"), str(native.RUST / "src/wire.rs"),
                                     str(native.RUST / "Cargo.toml"), str(native.RUST / "Cargo.lock"),
                                     str(sdk.SDK / key), str(sdk.SDK / "package.json")})
            self.assertFalse(changes["deletions"])
            out = Path(tmp)
            sdk.archives("nightly", version, out)
            sums = (out / "SDK-SHA256SUMS").read_text()
            for package, model in ((native.GO, "wire.go"), (native.RUST, "src/wire.rs")):
                archive = out / f"{package.name}-{version}.tar.gz"
                self.assertEqual(hashlib.sha256(archive.read_bytes()).hexdigest(), sdk.checksum(sums, archive.name))
                with tarfile.open(archive) as tar:
                    body = tar.extractfile(f"{package.name}/{model}").read()
                    self.assertIn(b"new_field", body)
                    self.assertIn(version.encode(), body)
                    if package == native.RUST:
                        cargo = tar.extractfile(f"{package.name}/Cargo.toml")
                        self.assertEqual(tomllib.load(cargo)["package"]["version"], version)
