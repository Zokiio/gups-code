cask "gups-code@nightly" do
  version "0.1.1-nightly.20261228.87"
  sha256 "d5a65e3235e3311052e989464a6c9ca006d21adc99be2af3dcdaa3af15cf010a"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
