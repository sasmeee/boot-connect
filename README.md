<p align="center">
  <img src="app-icon.svg" width="96" alt="BootConnect logo" />
</p>

<h1 align="center">BootConnect</h1>

<p align="center"><b>Start and control your Android phone from your PC. No buttons needed.</b></p>

<p align="center">
  <a href="https://github.com/sasmeee/boot-connect/releases/latest"><img src="https://img.shields.io/github/v/release/sasmeee/boot-connect?color=2563EB" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0A0A0B" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Windows-desktop-2563EB" alt="Windows">
  <img src="https://img.shields.io/badge/Android-adb_+_fastboot-3B82F6" alt="Android">
  <img src="https://img.shields.io/badge/Tauri-2-0A0A0B?logo=tauri" alt="Tauri 2">
  <img src="https://img.shields.io/badge/Rust-backend-0A0A0B?logo=rust" alt="Rust">
  <img src="https://img.shields.io/badge/React-TypeScript-2563EB?logo=react" alt="React">
  <img src="https://img.shields.io/badge/Tailwind-CSS_4-2563EB?logo=tailwindcss" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/shadcn-ui-0A0A0B" alt="shadcn/ui">
</p>

<p align="center">
  <img src="docs/screens/main-dark.png" width="49%" alt="BootConnect dark theme" />
  <img src="docs/screens/main-light.png" width="49%" alt="BootConnect light theme" />
</p>

---

## Why

Broken power or volume buttons? Plug your phone into your PC and BootConnect
turns it on and gives you on-screen Power and Volume buttons.

## Features

- **Start phone** from fastboot with one click
- **Autopilot**: starts the phone as soon as it shows up in fastboot
- **Phone buttons**: Power, Volume + and Volume − from your PC
- **Battery**: level, temperature and health
- **Restart** into Android, recovery or bootloader
- **Screenshot** saved to `Pictures\BootConnect`
- **One-time setup**: downloads adb + fastboot and the USB driver for you
- **Activity log** in terminal style
- Light, dark and system themes

## Use it

1. [Download](https://github.com/sasmeee/boot-connect/releases/latest) and install BootConnect
2. Finish the setup screen (tools + USB driver)
3. Phone **off**: hold **Volume Down** and plug in the cable
4. Phone **on**: turn on **USB debugging** (the app shows you how)

<p align="center">
  <img src="docs/screens/setup.png" width="70%" alt="BootConnect setup screen" />
</p>

> Some phones (like Xiaomi) also need **USB debugging (Security settings)**
> turned on for the Power and Volume buttons.

> Windows may say "Windows protected your PC" because the app isn't signed yet.
> Click **More info → Run anyway**.

> Windows releases will be code signed with free code signing provided by [SignPath.io](https://signpath.io), certificate by [SignPath Foundation](https://signpath.org).

See the [code signing policy](docs/code-signing.md) and [privacy policy](PRIVACY.md).

## Build from source

Needs [Rust](https://rustup.rs) (MSVC), [Bun](https://bun.sh) and
Visual Studio C++ Build Tools.

```bash
bun install
bun run tauri dev     # run
bun run tauri build   # make the installer
```

## Contact

[![Email Me](https://skillicons.dev/icons?i=gmail)](mailto:dev.sasmitha@gmail.com)