cask "gups-code@nightly" do
  version "0.1.1-nightly.20270102.93"
  sha256 "ad307173b12d95d29c4f004dc14387534dfffa8ad25c95bc8eb78963979ab202"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
