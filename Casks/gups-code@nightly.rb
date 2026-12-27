cask "gups-code@nightly" do
  version "0.1.1-nightly.20261227.86"
  sha256 "9af4153191b8e27774400aee49c12ac351fe21604fb64866bb79ccbcd3cc8a12"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
