cask "gups-code@nightly" do
  version "0.1.1-nightly.20261223.78"
  sha256 "4d7196e58f2dbfcd1c7ed58b705711d3b9094aeadac96bd352cc38d4073a1756"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
