cask "gups-code@nightly" do
  version "0.1.1-nightly.20261220.70"
  sha256 "4f91e80755c0409063d23de6349883d8446145544e5bff5c0ad4a50f3d345bad"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
