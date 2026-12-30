<div align="center">

<br/>

<img src="Logo.png" alt="Cantify logo" width="160" />

# Cantify

### Studio Music Player — Web, Extension, Android, TV & Wear OS

*Streams YouTube Music, Spotify playlists, and word-synced lyrics from one quiet studio interface. Inspired by and synced with [BitChord](https://github.com/TeamBitChord/BitChord).*

<br/>

[![Live App](https://img.shields.io/badge/Live_App-cantify.vercel.app-0071E3?style=for-the-badge&labelColor=0d1117)](https://cantify.vercel.app)
[![License](https://img.shields.io/github/license/candraprasetya/cantify?style=for-the-badge&labelColor=0d1117)](https://github.com/candraprasetya/cantify/blob/candraprasetya/LICENSE)
[![Web Stack](https://img.shields.io/badge/Web-React_19_%7C_Vite_%7C_TS-18181b?style=for-the-badge&labelColor=0d1117)](web/)
[![Mobile Stack](https://img.shields.io/badge/Mobile-Kotlin_%7C_Compose-18181b?style=for-the-badge&labelColor=0d1117)](app/)

<br/>

[**Web & Extension**](#web--extension) · [**Features**](#features) · [**Project Structure**](#project-structure) · [**Development**](#development) · [**Deploy**](#deploy) · [**Disclaimer**](#disclaimer--license)

</div>

> [!IMPORTANT]
> Cantify is an independent project and is not affiliated with, endorsed by, or connected to YouTube, Google, or Spotify in any way. Use it at your own discretion.

---

## Preview — [cantify.vercel.app](https://cantify.vercel.app)

<table>
  <tr>
    <td width="72%" align="center" valign="top">
      <img src="docs/screenshots/desktop-home.png" alt="Cantify Desktop Web Player" width="100%" />
      <br/>
      <sub><strong>Desktop</strong> · Frosted Liquid Glass Sidebar, Unified Search &amp; Floating PlayerBar</sub>
    </td>
    <td width="28%" align="center" valign="top">
      <img src="docs/screenshots/mobile-home.png" alt="Cantify Mobile PWA" width="100%" />
      <br/>
      <sub><strong>Mobile PWA</strong> · Apple Liquid Glass Dock &amp; Background Play</sub>
    </td>
  </tr>
</table>

## Features

<table>
  <tr>
    <td width="50%" valign="top">

### Web Studio Player (`web/`)
- **Karaoke Mode** — Real-time Mid/Side vocal remover with 110 Hz bass bypass and vocal-presence dip filters.
- **Pitch / Transpose** — Live key shifting (`-6` to `+6` semitones) powered by `signalsmith-stretch`, accessible directly from the PlayerBar popover.
- **Extensionless & Mobile Playback** — Built-in `/api/yt` serverless proxy (`web/api/yt.ts`) and YouTube IFrame fallback with Video toggle so playback works on mobile and desktop without requiring the browser extension.
- **Apple Liquid Glass Mobile UI** — Translucent mobile dock, mini-player, and spring animations.
- **Companion Browser Extension** — Manifest V3 extension (`web/extension/`) for Chrome/Edge/Brave & Firefox for direct client-side requests.
- **Word-Synced Lyrics & Visuals** — Apple-like animated lyrics (`@uimaxbai/am-lyrics`), mesh gradients, and Nerd Stats.

    </td>
    <td width="50%" valign="top">

### Android, TV & Wear OS (`app/`, `tv/`, `wearos/`)
- **Hi-Res Lossless Audio** — FLAC/ALAC playback from pluggable module sources, with YouTube Music fallback.
- **Bit-Perfect USB Exclusive Output** — Sends lossless tracks directly to a USB DAC unchanged at native sample rate and bit depth.
- **Automix [Beta]** — DJ-style transitions with beat-matching (`beat_this_final0_q8.onnx`) and tempo-stretching.
- **Connectivity & Sync** — Google/YouTube Music login, Spotify playlists & Liked Songs, Discord Rich Presence, Last.fm & ListenBrainz scrobbling, Google Drive backup, Listen Together, and LAN Connect / PC Speaker.
- **Multi-Form Factor** — Android mobile, Android Auto, Android TV (`tv/`), and Wear OS (`wearos/`).
- **Proxy & Network Controls** — HTTP/SOCKS5 proxy support ([details](docs/PROXY.md)) and per-network quality limits.

    </td>
  </tr>
</table>

---

## Project Structure

| Path | Description |
| :--- | :--- |
| [`web/app`](web/app) | Web player — React 19, Vite, TypeScript, TanStack Query, Zustand, Tailwind CSS v4 |
| [`web/extension`](web/extension) | Companion Manifest V3 browser extension (Chromium & Firefox via WXT) |
| [`web/shared`](web/shared) | Typed page ↔ extension bridge protocol and client |
| [`web/api`](web/api) | Vercel serverless `/api/yt` proxy for extensionless & mobile playback |
| [`app`](app) | Android mobile application (Kotlin, Jetpack Compose, C++/JNI audio engine) |
| [`tv`](tv) | Android TV application |
| [`wearos`](wearos) | Wear OS companion application |
| [`shared`](shared) / [`sharedUi`](sharedUi) | Shared Kotlin Multiplatform business logic and Compose UI |

---

## Development

### Web & Extension

Requires **Node.js >= 22** (with `corepack` enabled for `pnpm`).

```bash
# Install workspace dependencies
corepack pnpm --dir web install

# Run the web app (http://localhost:5173)
corepack pnpm --dir web dev

# Typecheck & production build
corepack pnpm --dir web typecheck
corepack pnpm --dir web build
```

For companion extension setup (Chrome/Firefox unpacked loading, packaging zips, and environment variables), see [`web/README.md`](web/README.md).

### Android / Kotlin Targets

Requires JDK and Android SDK (`ANDROID_HOME` or `local.properties`).

```bash
# Build Android debug APK
./gradlew :app:assembleDebug

# Run unit tests
./gradlew test
```

---

## Deploy

The web app is configured for **Vercel** via [`web/vercel.json`](web/vercel.json):

| Setting | Value |
| :--- | :--- |
| **Root Directory** | `web` |
| **Install Command** | `pnpm install` |
| **Build Command** | `pnpm --filter @bitchord/app build` |
| **Output Directory** | `app/dist` |

---

## Credits & Upstream

Cantify is forked from and keeps upstream compatibility with [**TeamBitChord/BitChord**](https://github.com/TeamBitChord/BitChord).  
Lyrics and audio tooling credits include [am-lyrics](https://github.com/binimum/am-lyrics), [BetterLyrics](https://github.com/better-lyrics/better-lyrics), [LyricsPlus](https://github.com/ibratabian17/YouLyPlus), [SimpMusic](https://github.com/maxrave-dev/SimpMusic), [LRCLIB](https://lrclib.net), and [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/).

Additional project docs: [Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Maintainers](MAINTAINERS.md) · [Additional Docs](ADDITIONAL.md)

---

## Disclaimer & License

- **No Media Hosting:** Cantify does not host, upload, or store copyrighted media files. It streams directly from user-authenticated or public-facing endpoints and local storage.
- **Fair Use:** Provided for personal and educational use. Users are responsible for complying with applicable copyright laws and third-party Terms of Service.
- **License:** Licensed under the **GNU General Public License v3.0 (GPLv3)**. See [`LICENSE`](LICENSE) for full terms.
