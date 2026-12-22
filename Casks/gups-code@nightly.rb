cask "gups-code@nightly" do
  version "0.1.1-nightly.20261222.75"
  sha256 "aab5e14b2b1e9d25f3d5a86d7ec0440532aeac96fef5125b447bfce5cca88bf3"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
