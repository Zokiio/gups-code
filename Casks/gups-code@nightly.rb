cask "gups-code@nightly" do
  version "0.1.1-nightly.20261223.80"
  sha256 "81bd8e59eda479f424a971a01543d167ab44aea78e4a92c6346ee58e8848644f"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
