cask "gups-code@nightly" do
  version "0.1.1-nightly.20261225.83"
  sha256 "39add84166f4ae620faf85dd6e81088e2697701d2871204a646e988674d86f1f"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
