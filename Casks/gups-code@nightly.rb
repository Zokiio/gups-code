cask "gups-code@nightly" do
  version "0.1.1-nightly.20261219.69"
  sha256 "171e9c92f0c7649e83988de71633fd50786c806ffc3a0c9d3e9e2334971b484e"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
