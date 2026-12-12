# Gups Code

[Download Gups Code](https://releases.gups.ai/code/) for macOS, Windows or Linux.
This repository distributes releases and the Homebrew cask.

## Install the nightly on Apple Silicon

Quit Gups Code first. If you already installed the nightly from a DMG, move
`Gups Code (Nightly).app` out of Applications and keep it as a backup until
the Homebrew copy works. Leave your data in `~/.gups` in place.

```sh
brew tap zokiio/gups https://github.com/Zokiio/homebrew-gups.git
brew install --cask zokiio/gups/gups-code@nightly
```

## Update

Quit the app, then run the following command and reopen it.

```sh
brew upgrade --cask gups-code@nightly
```

Use Homebrew for desktop updates once you switch. If the app offers to update
the running local daemon, let active turns finish before accepting the restart.

## Uninstall

```sh
brew uninstall --cask gups-code@nightly
```

This leaves your projects and Gups data in place.
