cask "gups-code@nightly" do
  version "0.1.1-nightly.20261229.90"
  sha256 "d52e9d6c820d5c72fd3f9ad209242c377846ae70443c432dffbe81145c30cfe0"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
