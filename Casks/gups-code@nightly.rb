cask "gups-code@nightly" do
  version "0.1.1-nightly.20261213.63"
  sha256 "77a929a0142513bca0209bfdd48d073f30f9258baa79d99f8299895cb9e4e079"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
