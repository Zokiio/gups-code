<p align="center">
  <a href="https://code.gups.ai/"><img src="assets/gups-mascot.png" width="112" alt="Gups Code website"></a>
</p>

<h1 align="center">Gups Code</h1>

<p align="center">
  Run <strong>Codex, Claude, and GitHub Copilot</strong> side by side in one desktop app.
</p>

<p align="center">
  <a href="https://releases.gups.ai/code/"><strong>Download Gups Code</strong></a> ·
  <a href="https://code.gups.ai/docs/getting-started/">Getting started</a> ·
  <a href="packages/gups-sdk">TypeScript SDK</a> ·
  <a href="https://github.com/Zokiio/gups-code/releases">Releases and checksums</a> ·
  <a href="https://github.com/Zokiio/gups-code/issues">Report an issue</a>
</p>

Give each task its own Git worktree so agents can work in parallel without
editing the same files. Review diffs and terminal output alongside the conversation.
Run tasks locally or [connect over SSH](https://code.gups.ai/docs/self-hosting/)
to use the repository and agent login on another machine.

## Get started

1. [Download the nightly build](https://releases.gups.ai/code/) for macOS (Apple Silicon),
   Windows (x64), or Linux (x64). On a Mac, you can also [install with Homebrew](#install-the-nightly-on-apple-silicon).
2. [Install and sign in to at least one agent CLI](https://code.gups.ai/docs/getting-started/#provider-cli-requirements)
   on the machine where it will run. In Gups Code, check **Settings → Providers**.
3. Choose **Add project** and open a Git repository. Start a thread, select **New worktree**,
   and pick an agent. Try asking it to check the setup instructions in your README.

## Build a TypeScript client

Use [`@gups/sdk`](packages/gups-sdk) to connect to a Gups daemon, list projects,
watch threads, and submit commands. The source here tracks the published nightly.
The [SDK guide](https://code.gups.ai/docs/sdk/) walks through a first client.

```sh
git clone https://github.com/Zokiio/gups-code.git
cd gups-code/packages/gups-sdk
pnpm install --frozen-lockfile
pnpm check
```

## Install the nightly on Apple Silicon

This repository hosts the Homebrew cask and [desktop releases](https://github.com/Zokiio/gups-code/releases).

Quit Gups Code first. If you already installed the nightly from a DMG, move
`Gups Code (Nightly).app` out of Applications and keep it as a backup until
the Homebrew copy works. Leave your data in `~/.gups` in place.

```sh
brew tap zokiio/gups https://github.com/Zokiio/gups-code.git
brew install --cask zokiio/gups/gups-code@nightly
```

### Update

Quit the app, then run the following command and reopen it.

```sh
brew upgrade --cask gups-code@nightly
```

Use Homebrew for desktop updates once you switch. If the app offers to update
the running local daemon, let active turns finish before accepting the restart.

### Uninstall

```sh
brew uninstall --cask gups-code@nightly
```

This leaves your projects and Gups data in place.
