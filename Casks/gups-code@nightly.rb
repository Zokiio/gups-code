cask "gups-code@nightly" do
  version "0.1.1-nightly.20261221.74"
  sha256 "2fa8891eb90231d383d63d21b59ec06bac46ceee345c0f6dc2a9649b3f9ee52d"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
