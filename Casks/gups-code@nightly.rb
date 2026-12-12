cask "gups-code@nightly" do
  version "0.1.1-nightly.20261212.57"
  sha256 "44627152213815daa10499ef558b8e3b1ff20c91c5bf96f4da89b31d7f9bcc77"

  url "https://releases.gups.ai/code/nightly/#{version}/Gups.Code.Nightly._#{version}_aarch64.dmg"
  name "Gups Code (Nightly)"
  desc "Desktop for coding agents"
  homepage "https://code.gups.ai/"

  depends_on arch: :arm64

  app "Gups Code (Nightly).app"
end
