cask "gups-code@nightly" do
  version "0.1.1-nightly.20261224.82"
  sha256 "5bf8ade77dab53598d754c96b1dc528b41d06198cc32a275d61f820a4a09411b"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
