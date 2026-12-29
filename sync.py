"""Build the Homebrew cask from an immutable, published desktop release."""
import hashlib
import re
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen


ROOT = "https://releases.gups.ai/code"
CHANNELS = {
    "nightly": ("gups-code@nightly", "Gups Code (Nightly)", "Gups.Code.Nightly."),
    "stable": ("gups-code", "Gups Code", "Gups.Code"),
}


def validate(channel, version):
    pattern = r"[0-9]+\.[0-9]+\.[0-9]+"
    if channel == "nightly":
        pattern += r"-nightly\.[0-9]{8}\.[0-9]+"
    if not re.fullmatch(pattern, version):
        raise ValueError(f"Invalid {channel} version")


def should_update(cask, version):
    if not cask:
        return True
    current = re.search(r'^  version "([^"]+)"$', cask, re.MULTILINE)[1]
    def parts(value):
        return tuple(map(int, re.findall(r"[0-9]+", value)))
    return parts(version) > parts(current)


def checksum(sums, name):
    matches = re.findall(r"^([0-9a-f]{64})  " + re.escape(name) + "$", sums, re.MULTILINE)
    if len(matches) != 1:
        raise ValueError(f"Expected a single SHA-256 for {name}")
    return matches[0]


def render(channel, version, sums, receipt):
    validate(channel, version)
    token, product, prefix = CHANNELS[channel]
    dmg = f"{prefix}_{version}_aarch64.dmg"
    digest = checksum(sums, dmg)
    if hashlib.sha256(receipt).hexdigest() != checksum(sums, "NOTARIZATION"):
        raise ValueError("Invalid notarization record checksum")
    if not re.search(r"^" + re.escape(dmg) + r"\t[^\t\n]+\tAccepted$", receipt.decode(), re.MULTILINE):
        raise ValueError(f"No accepted notarization for {dmg}")
    return f'''cask "{token}" do
  version "{version}"
  sha256 "{digest}"

  url "{ROOT}/{channel}/#{{version}}/{prefix}_#{{version}}_aarch64.dmg"
  name "{product}"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "{product}.app"
end
'''


def fetch(url, timeout):
    return urlopen(Request(url, headers={"User-Agent": "Gups-Code-Homebrew/1.0"}), timeout=timeout)


def read(url):
    with fetch(url, timeout=30) as response:
        return response.read()


def prepare(channel):
    token, _, prefix = CHANNELS[channel]
    path = Path("Casks", token + ".rb")
    try:
        version = read(f"{ROOT}/{channel}/VERSION").decode().strip()
    except HTTPError as error:
        if channel == "stable" and error.code == 404 and not path.exists():
            return
        raise
    validate(channel, version)
    current = path.read_text() if path.exists() else ""
    if not should_update(current, version):
        return
    base = f"{ROOT}/{channel}/{version}"
    sums = read(f"{base}/SHA256SUMS").decode()
    cask = render(channel, version, sums, read(f"{base}/NOTARIZATION"))
    dmg = f"{prefix}_{version}_aarch64.dmg"
    with fetch(f"{base}/{dmg}", timeout=90) as response:
        if hashlib.file_digest(response, "sha256").hexdigest() != checksum(sums, dmg):
            raise ValueError(f"Bad download checksum for {dmg}")
    path.write_text(cask, newline="\n")
    print(version)


def notes(channel, version):
    validate(channel, version)
    token, _, prefix = CHANNELS[channel]
    base = f"{ROOT}/{channel}/{version}"
    sums = read(f"{base}/SHA256SUMS").decode()
    if any(line.endswith("  release-notes.md") for line in sums.splitlines()):
        summary = read(f"{base}/release-notes.md")
        if hashlib.sha256(summary).hexdigest() != checksum(sums, "release-notes.md"):
            raise ValueError("Invalid release notes checksum")
        print(summary.decode().strip())
        print("\n### Downloads\n")
    installers = {
        "aarch64.dmg": "macOS - Apple Silicon",
        "x64.dmg": "macOS - Intel",
        "x64-setup.exe": "Windows - x64",
        "amd64.AppImage": "Linux - AppImage",
        "amd64.deb": "Linux - Debian / Ubuntu",
    }
    print(f"[SHA-256 checksums]({base}/SHA256SUMS)\n")
    if any(line.endswith("  gups-sdk.tgz") for line in sums.splitlines()):
        checksum(sums, "gups-sdk.tgz")
        print(f"- [TypeScript SDK]({base}/gups-sdk.tgz)")
        print("- Go and Rust SDK source archives and `SDK-SHA256SUMS` are attached below.")
    for suffix, label in installers.items():
        name = f"{prefix}_{version}_{suffix}"
        if any(line.endswith("  " + name) for line in sums.splitlines()):
            checksum(sums, name)
            print(f"- [{label}]({base}/{name})")


if __name__ == "__main__":
    if len(sys.argv) == 3:
        notes(sys.argv[1], sys.argv[2])
    else:
        prepare(sys.argv[1])
