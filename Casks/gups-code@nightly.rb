cask "gups-code@nightly" do
  version "0.1.1-nightly.20261229.91"
  sha256 "09f3066e6e06b66ba44598eae142611f8f96837564e79867853634502a1ace6d"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
