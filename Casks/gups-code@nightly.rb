cask "gups-code@nightly" do
  version "0.1.1-nightly.20261221.72"
  sha256 "33afeda613f932dc92a6acd6a8eb282621121b9a3ec84ea3db820dbe08c9a2ef"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
