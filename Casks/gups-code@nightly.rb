cask "gups-code@nightly" do
  version "0.1.1-nightly.20261228.88"
  sha256 "49caed660aa00be03ebba40883bc92f8dbdb4de1dd7341834fcc05775eee9d4e"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
