cask "gups-code@nightly" do
  version "0.1.1-nightly.20261212.60"
  sha256 "caceafe1d49ff4887ef584a4689013bff74c3fb6950dbf818642c925f940dfdf"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
