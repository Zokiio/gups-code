cask "gups-code@nightly" do
  version "0.1.1-nightly.20261216.67"
  sha256 "eb47995f9a3dd2a4e528cc44355a884164c62cba7f4a1093ecbe5c0d2a399adb"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
