cask "gups-code@nightly" do
  version "0.1.1-nightly.20261216.66"
  sha256 "e1081870a7f9b942d7b59abb304f436063c9c371aaa6090c14b18e742f731b5e"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
