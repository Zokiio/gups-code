"""Prepare a single GitHub-signed SDK update from the published nightly."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile

from sync import ROOT, checksum, read, validate

SDK = Path("packages/gups-sdk")
ASSET = "gups-sdk.tgz"
QUERY = """mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}"""


def download(version):
    validate("nightly", version)
    base = f"{ROOT}/nightly/{version}"
    sums = read(f"{base}/SHA256SUMS").decode()
    if not any(line.endswith("  " + ASSET) for line in sums.splitlines()):
        return None  # Releases before SDK distribution.
    digest = checksum(sums, ASSET)
    data = read(f"{base}/{ASSET}")
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Invalid SDK checksum")

    files = {}
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
        for item in archive:
            name = item.name.removeprefix("package/")
            if (not item.isfile() or name == item.name or name in files or not re.fullmatch(
                    r"README\.md|\.gitignore|package\.json|pnpm-(?:lock|workspace)\.yaml|tsconfig\.json|"
                    r"examples/watch\.ts|src/(?:generated/)?[a-zA-Z0-9_-]+\.(?:ts|json)", name)):
                raise ValueError(f"Unexpected SDK file: {item.name}")
            files[name] = archive.extractfile(item).read()
    manifest = json.loads(files["package.json"])
    if manifest["name"] != "@gups/sdk" or manifest["version"] != version:
        raise ValueError("Wrong SDK package or version")
    if "." not in manifest["exports"] or not all(
            path.removeprefix("./") in files for path in manifest["exports"].values()):
        raise ValueError("Missing SDK entry point")
    return files


def changes(old, new):
    return {
        "additions": [{"path": str(SDK / name), "contents": base64.b64encode(data).decode()}
                      for name, data in new.items() if old.get(name) != data],
        "deletions": [{"path": str(SDK / name)} for name in sorted(old.keys() - new.keys())],
    }


def main(version):
    if json.loads((SDK / "package.json").read_text())["version"] == version:
        return
    files = download(version)
    if files is None:
        return
    tracked = subprocess.check_output(["git", "ls-files", "-z", "--", SDK]).decode().split("\0")
    old = {str(Path(path).relative_to(SDK)): Path(path).read_bytes() for path in tracked if path}
    request = {
        "branch": {"repositoryNameWithOwner": os.environ["GITHUB_REPOSITORY"], "branchName": "releases"},
        "expectedHeadOid": os.environ["GITHUB_SHA"],
        "message": {"headline": f"Publish @gups/sdk {version}"},
        "fileChanges": changes(old, files),
    }
    print(json.dumps({"query": QUERY, "variables": {"input": request}}))


if __name__ == "__main__":
    main(sys.argv[1])
