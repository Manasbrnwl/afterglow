<p align="center">
  <img src="assets/brand/banner.png" alt="AFTERGLOW: Turn your phone into your personal music frame." width="100%">
</p>

# AFTERGLOW

Turn your phone into your personal music frame. Pick a favourite photo, play music, and watch synchronised lyrics float over it, full screen, on a phone propped up on your desk.

It is a digital art frame that happens to know the words, not a conventional music player.

> **Status:** feature-complete for the Android MVP: every acceptance criterion in the brief works and was checked on a device (see [Acceptance criteria](#acceptance-criteria)). iOS compiles from the same code but has not been run on an iPhone yet, and Apple Music support isn't built (see [Not done yet](#not-done-yet)).

## Features

**The frame**
- Pick a photo with the system photo picker (no storage permission). It fills the screen edge to edge, with system bars hidden and the screen kept awake
- Fit: **Fill**, **Whole photo** or **Blurred edges**; pinch to zoom, drag to choose what shows; brightness and blur. Framing is saved per photo and survives rotation
- Recent photos: tap to switch, long-press to remove
- Optional clock and date, optional song title, and OLED burn-in protection (the text drifts a few pixels every few minutes)
- Tap to show controls; they hide again after 3, 4, 6 or 10 seconds (your choice)
- Portrait and landscape

**Lyrics**
- Import `.lrc` files (timed) or plain `.txt` (scrolled by hand). Lyrics are matched to songs by title and artist, and a ±0.5 s timing nudge is saved per song
- Three display modes: **Synced** (a few lines, the current one larger, gliding up), **Highlighted** (a page of lines with the current one lit) and **Manual** (all lines, scrolled by hand; it follows the song again after a pause)
- Customize with a live preview: drag the lyrics anywhere and rotate them (any angle, e.g. vertical or upside down for an unusual stand); font (serif, italic, sans), weight, size, colour, opacity, shadow, a background panel, line spacing, alignment, width and number of lines
- Presets: five built in (Classic, Poster, Quiet, Cinema, Page), plus your own saved looks

**Music**
- **Music on this phone:** add audio files and play them with lock-screen and notification controls; playback continues in the background, and the last song is restored (paused) when the app restarts
- **Another music app (Android):** follow what Spotify, YouTube Music or another player is playing, with play, pause and skip where that app allows, via Android's media session API (needs Notification Access, which the app explains)
- Controls are drawn only from what the active source actually supports, so nothing is shown that doesn't work

Everything stays on the phone: no account, no backend, nothing uploaded. AFTERGLOW never fetches lyrics from the web; you bring your own `.lrc` files. Which music integrations are possible on each platform, and why, is set out in [docs/ARCHITECTURE.md §1](docs/ARCHITECTURE.md#1-feasibility-analysis-read-this-first).

## Screenshots

| Home | Customize: text | Customize: layout |
|---|---|---|
| <img src="docs/screenshots/home-android.png" width="240" alt="Home: a live preview of the frame with the chosen photo and lyrics in the current style, recent photos, Music and lyrics, Customize display and Start display"> | <img src="docs/screenshots/customize-text-android.png" width="240" alt="Customize, Text tab: preview with dragged lyrics in a sans font and glow colour, font, weight, size and colour controls"> | <img src="docs/screenshots/customize-layout-android.png" width="240" alt="Customize, Layout tab: Highlighted mode with centred lyrics, display mode, alignment and line spacing controls"> |

| Customize: photo | Customize: presets | Settings |
|---|---|---|
| <img src="docs/screenshots/customize-photo-android.png" width="240" alt="Customize, Photo tab: the whole photo shown with blurred edges, fit, brightness and blur controls"> | <img src="docs/screenshots/customize-presets-android.png" width="240" alt="Customize, Presets tab: built-in presets and a saved preset called Desk evening"> | <img src="docs/screenshots/settings-android.png" width="240" alt="Settings: clock and date, song title, burn-in protection, auto-hide delay, and links"> |

| Display: clock and lyrics | Display: synced lyrics | Display: controls open |
|---|---|---|
| <img src="docs/screenshots/display-clock-android.png" width="240" alt="Display with the clock, date and song title at the top and synced lyrics in a background panel below"> | <img src="docs/screenshots/display-lyrics-android.png" width="240" alt="Full-screen photo with the current lyric line in bold, the previous line faded above and the next lines below"> | <img src="docs/screenshots/display-controls-android.png" width="240" alt="Display with controls: Done and Music buttons, song title, previous, pause and next, and lyric timing adjustment"> |

| Onboarding | Music & lyrics | |
|---|---|---|
| <img src="docs/screenshots/onboarding-android.png" width="240" alt="Onboarding: sunset logo, a drifting sample lyric, the headline and a Choose a photo button"> | <img src="docs/screenshots/music-android.png" width="240" alt="Music and lyrics: choose between music files on this phone or another music app, the song list with playback controls, and lyrics"> | |

Screenshots come from an Android emulator running a development build; the gear button in the top corner is the development menu and isn't in release builds. The photo and song are synthetic test fixtures, and the lyrics are original lines written for testing.

## Acceptance criteria

From the project brief, each checked on an Android device or emulator:

| # | Criterion | Status |
|---|---|---|
| 1 | Select a photo from the gallery | ✅ |
| 2 | Photo occupies the whole display | ✅ |
| 3 | Change image fitting and positioning | ✅ fit modes, pinch-zoom, pan |
| 4 | Import an LRC file | ✅ |
| 5 | Lyrics appear over the photo | ✅ |
| 6 | Lyrics synchronise with playback timestamps | ✅ checked against the media session position |
| 7 | Current lyric highlighted | ✅ |
| 8 | Drag lyrics anywhere | ✅ |
| 9 | Customize typography and colours | ✅ |
| 10 | Save and restore display presets | ✅ survives an app restart |
| 11 | Controls disappear automatically | ✅ |
| 12 | Reveal controls with a tap | ✅ |
| 13 | Screen stays awake on the display | ✅ |
| 14 | Portrait and landscape | ✅ |
| 15 | Works without a backend | ✅ |
| 16 | No unsupported integrations presented as working | ✅ capability-driven controls; iOS says what it can't do |

## Not done yet

- **iPhone / iPad:** the code is cross-platform and builds for iOS, but it hasn't been run on an Apple device. That needs a paid Apple Developer account and an EAS build (see below)
- **Apple Music on iOS:** not built. iOS lets apps read only their own playback or the system Music app, which needs a Swift module and MusicKit permission. On iPhone today, AFTERGLOW plays music files you add
- **Spotify / YouTube Music on iPhone:** not possible with public APIs (see the architecture doc)
- **A real Spotify or YouTube Music session** hasn't been tested end to end, because the test emulator has neither app. The Android code uses the standard media session API those apps publish
- **Release signing and store listing:** the bundle ID `com.afterglow.app` is a placeholder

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
src/screens/      Screen bodies: onboarding · home · display · customize · music · settings
src/components/   common · controls · dashboard · lyrics · music
src/services/     display (style, framing) · images · lyrics (parser, sync, import) · music (providers) · storage
src/store/        Zustand stores (background, display, playback, library, lyrics)
src/theme/        Design tokens
modules/          afterglow-media-sessions: local Expo module (Kotlin) for Android now-playing
plugins/          Config plugins (Windows long-path CMake fix)
qa/fixtures/      Original test lyrics; scripts/make-demo-audio.js synthesises the matching track
```

## Notes before release

- `com.afterglow.app` in [app.config.ts](app.config.ts) is a placeholder bundle ID. Pick the final one before the first store upload.
- **Windows: keep the clone at a short path** (e.g. `C:\dev\afterglow`) and outside OneDrive. The native C++ build (Reanimated worklets) creates paths longer than the 260-character Windows limit that the Android SDK's bundled ninja can handle, so builds under deep folders such as `OneDrive\Documents\…` fail.

## Brand assets

<p align="center"><img src="assets/brand/logo-sheet.png" width="720" alt="AFTERGLOW logo: horizontal and stacked lockups on dark and light backgrounds"></p>

The mark is a sun setting on the horizon, its reflection drawn as fading lyric lines; in the horizontal lockup the name sits on that horizon. The wordmark is Fraunces Light, converted to outlines so the files need no font.

| File | Use |
|---|---|
| [logo-horizontal-on-dark.svg](assets/brand/logo-horizontal-on-dark.svg) · [.png](assets/brand/logo-horizontal-on-dark.png) | Main logo on dark backgrounds |
| [logo-horizontal-on-light.svg](assets/brand/logo-horizontal-on-light.svg) · [.png](assets/brand/logo-horizontal-on-light.png) | Main logo on light backgrounds (deeper colours) |
| [logo-stacked-on-dark.svg](assets/brand/logo-stacked-on-dark.svg) · [.png](assets/brand/logo-stacked-on-dark.png) | Square-ish spaces, dark |
| [logo-stacked-on-light.svg](assets/brand/logo-stacked-on-light.svg) · [.png](assets/brand/logo-stacked-on-light.png) | Square-ish spaces, light |
| [logo-horizontal-mono-white.svg](assets/brand/logo-horizontal-mono-white.svg) · [mono-black](assets/brand/logo-horizontal-mono-black.svg) | One-colour use: watermarks, print, embossing |
| [logo-mark.svg](assets/brand/logo-mark.svg) | The app icon |

Palette: background `#0B0A0F` · glow `#F2B880` · ember `#E8735A` · text `#F4F1EC`. Regenerate the lockups with [scripts/make-logo.js](scripts/make-logo.js).

## License

[MIT](LICENSE). The AFTERGLOW name and logo are not covered by the license; please don't use them for your own app.
