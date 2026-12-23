cask "gups-code@nightly" do
  version "0.1.1-nightly.20261223.81"
  sha256 "3bb9587ad8ddbd88f6d923a0b436b019fef7917586113f18025433b8617b7d8f"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
