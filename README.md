<p align="center">
  <img src="assets/brand/banner.png" alt="AFTERGLOW: Turn your phone into your personal music frame." width="100%">
</p>

# AFTERGLOW

Turn your phone into your personal music frame. Pick a favourite photo, play music, and watch synchronised lyrics float over it, full screen, on a phone propped up on your desk.

It is a digital art frame that happens to know the words, not a conventional music player.

> **Status:** early development (Phase 1: foundation & UI). Nothing below the "Planned" line is working yet.

## Features

**Working now**
- Cross-platform project for Android and iOS / iPadOS, both orientations
- Local storage foundation (MMKV preferences, SQLite with versioned migrations)

**Planned** (see the [phase plan](docs/ARCHITECTURE.md#5-phase-1--foundation--ui-implementation-plan))
- Full-screen gallery photo with cover / contain / blurred fit, pinch-zoom and reposition
- LRC lyrics import, timestamp sync, current-line highlight, manual timing offset
- Drag lyrics anywhere; fonts, colour, opacity, shadow, line spacing, backdrop; saved presets
- Music sources: local files (both platforms), any player via Android's media session, Apple Music on iOS
- Auto-hiding controls, keep-awake display mode, OLED burn-in protection

Which music integrations are possible on each platform, and why (Spotify and YouTube Music limits included), is set out in [docs/ARCHITECTURE.md §1](docs/ARCHITECTURE.md#1-feasibility-analysis-read-this-first).

## Screenshots

| Onboarding (Android) |
|---|
| <img src="docs/screenshots/onboarding-android.png" width="280" alt="Onboarding screen: sunset logo, a drifting sample lyric, the headline and a Choose a photo button"> |

More screens will be added as each phase lands.

## Stack

Expo SDK 58 (development builds, not Expo Go), React Native 0.88, TypeScript (strict), Expo Router, Reanimated 4, Gesture Handler, Zustand, MMKV, expo-sqlite.
Targets: **Android 8.0+ (API 26)** and **iOS / iPadOS 16.4+**.

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20 LTS or newer | |
| JDK | 17 | `java -version` |
| Android SDK | Platform + build tools for the `compileSdk` Gradle reports | Set `ANDROID_HOME`; `adb` on `PATH` |
| Android device or emulator | API 26+ | USB debugging on for a physical device |
| EAS account + Apple Developer Program | iOS only | iOS builds run in the cloud; no Mac needed |

## Run on Android (Windows / macOS / Linux)

```bash
npm install
npm run android          # = expo run:android: generates android/, builds, installs the dev client
npm start                # Metro bundler (if not already started)
```

`android/` and `ios/` are **generated** from [app.config.ts](app.config.ts) (Continuous Native Generation) and are git-ignored. Never edit them by hand. After changing native config or adding a native package, run `npx expo prebuild --clean` and rebuild.

## Run on iPhone / iPad (from Windows)

iOS cannot be compiled on Windows, so it is built by EAS in the cloud:

```bash
npx eas-cli@latest login
npx eas-cli@latest device:create     # register your iPhone (once)
npm run build:ios:dev                # development build, installed via the link EAS gives you
npm start                            # then open the dev build on the phone; same Wi-Fi as this PC
```

Needs a paid Apple Developer Program membership. On a Mac, `npm run ios` builds locally instead.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run doctor           # expo-doctor: SDK/dependency compatibility
```

Always install native packages with `npx expo install <pkg>` so the versions match SDK 58.

## Project layout

```
src/app/          Expo Router routes (thin)
src/screens/      Screen bodies
src/components/   common · dashboard · lyrics · music · customization
src/services/     images · lyrics (parser, synchronization, providers) · music (providers, playback) · storage
src/store/        Zustand stores
src/theme/        Design tokens
modules/          Local Expo native modules (Kotlin + Swift), added in later phases
```

## Notes before release

- `com.afterglow.app` in [app.config.ts](app.config.ts) is a placeholder bundle ID. Pick the final one before the first store upload.
- The debug manifest includes `SYSTEM_ALERT_WINDOW` (dev tooling). Add it to `android.blockedPermissions` for release builds.
- **Windows: keep the clone at a short path** (e.g. `C:\dev\afterglow`) and outside OneDrive. The native C++ build (Reanimated worklets) creates paths longer than the 260-character Windows limit that the Android SDK's bundled ninja can handle, so builds under deep folders such as `OneDrive\Documents\…` fail.

## Brand assets

| | |
|---|---|
| <img src="assets/brand/logo-mark.png" width="96" alt="AFTERGLOW logo mark"> | Logo mark: a sun setting on the horizon, its reflection drawn as fading lyric lines. Sources are in [assets/brand/](assets/brand/) (SVG); the app icons in `assets/` are rendered from them. |

Palette: background `#0B0A0F` · glow `#F2B880` · ember `#E8735A` · text `#F4F1EC`.

## License

All rights reserved. No license has been chosen yet.
