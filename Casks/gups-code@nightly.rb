cask "gups-code@nightly" do
  version "0.1.1-nightly.20261215.64"
  sha256 "62014904be23d5ce6049be135face809f907de4c17ac6b4c6b5967c2cb039649"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
