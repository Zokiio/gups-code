cask "gups-code@nightly" do
  version "0.1.1-nightly.20261222.77"
  sha256 "e07dcf364d9face08b004288dcc044c95c8a8ab0c4beb2755b5e01b94ab9051a"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
