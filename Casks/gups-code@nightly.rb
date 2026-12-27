cask "gups-code@nightly" do
  version "0.1.1-nightly.20261226.85"
  sha256 "f0c06920debfd81af64229469fbcbbd8d399b450c312aa8b9ec0773de923f289"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
