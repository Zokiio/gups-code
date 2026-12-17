cask "gups-code@nightly" do
  version "0.1.1-nightly.20261216.68"
  sha256 "be1e8d114a984a7c3c7a3268c6c017567a0aa4b5ae50c27f7c96a61467d9f329"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
