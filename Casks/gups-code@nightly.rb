cask "gups-code@nightly" do
  version "0.1.1-nightly.20261220.71"
  sha256 "83cd3dcc5f2ae8b968b9b09d4d1a9148be4a46117e8bedf02ca3a6f1bd298ac2"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
