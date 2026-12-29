"""Prepare a single GitHub-signed SDK update from the published nightly."""
import base64
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile

import native
from sync import ROOT, checksum, read, validate

SDK = Path("packages/gups-sdk")
ASSET = "gups-sdk.tgz"
QUERY = """mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}"""


def download(version, channel="nightly"):
    validate(channel, version)
    base = f"{ROOT}/{channel}/{version}"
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


def archives(channel, version, out):
    files = download(version, channel)
    if files is None:
        return
    generated = native.generate(files, version)
    out.mkdir(parents=True, exist_ok=True)
    sums = []
    for package in (native.GO, native.RUST):
        path = out / f"{package.name}-{version}.tar.gz"
        tracked = subprocess.check_output(["git", "ls-files", "-z", "--", package]).decode()
        with (gzip.GzipFile(path, "wb", mtime=0) as compressed,
              tarfile.open(fileobj=compressed, mode="w") as archive):
            for name in sorted(filter(None, tracked.split("\0"))):
                source = Path(name)
                if source.is_symlink() or not source.is_file():
                    raise ValueError(f"Unexpected SDK source: {name}")
                data = generated[source] if source in generated else source.read_bytes()
                info = tarfile.TarInfo(f"{package.name}/{source.relative_to(package)}")
                info.size = len(data)
                archive.addfile(info, io.BytesIO(data))
        sums.append(f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}\n")
    (out / "SDK-SHA256SUMS").write_text("".join(sums))


def main(version):
    if json.loads((SDK / "package.json").read_text())["version"] == version:
        return
    files = download(version)
    if files is None:
        return
    tracked = subprocess.check_output(["git", "ls-files", "-z", "--", SDK]).decode().split("\0")
    old = {str(Path(path).relative_to(SDK)): Path(path).read_bytes() for path in tracked if path}
    delta = changes(old, files)
    for path, data in native.generate(files, version).items():
        if path.read_bytes() != data:
            delta["additions"].append({"path": str(path), "contents": base64.b64encode(data).decode()})
    request = {
        "branch": {"repositoryNameWithOwner": os.environ["GITHUB_REPOSITORY"], "branchName": "releases"},
        "expectedHeadOid": os.environ["GITHUB_SHA"],
        "message": {"headline": f"Publish Gups SDKs {version}"},
        "fileChanges": delta,
    }
    print(json.dumps({"query": QUERY, "variables": {"input": request}}))


if __name__ == "__main__":
    if sys.argv[1] == "archives":
        archives(sys.argv[2], sys.argv[3], Path(sys.argv[4]))
    else:
        main(sys.argv[1])
