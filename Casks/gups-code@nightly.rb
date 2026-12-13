cask "gups-code@nightly" do
  version "0.1.1-nightly.20261213.62"
  sha256 "bb0d71ecbe2117a0487da9a6839269dc2bcf6c9fefabe1aec93c52d5284171c3"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
