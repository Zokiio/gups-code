cask "gups-code@nightly" do
  version "0.1.1-nightly.20261223.79"
  sha256 "7c948829f1ae07bd4959bb90243c3d536ebf21495e79d3bacba9d04a9f35d1b2"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
