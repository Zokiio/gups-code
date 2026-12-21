cask "gups-code@nightly" do
  version "0.1.1-nightly.20261221.73"
  sha256 "7a35b3787d31135c7c0215cccd6e96011dc9ee26fc19de19e55a4a3e70d10cd0"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
