# AFTERGLOW — Architecture, Feasibility & Phase 1 Plan

> Status (2026-12-29): Android MVP complete. Phases 1–5 are implemented and checked on a device; Phase 6 is partly done (see §7). Items marked **[verify]** depend on third-party terms that change often.
> Items marked **[verify]** depend on third-party terms that change often and must be re-checked against the live docs before the feature ships.

---

## 1. Feasibility analysis (read this first)

### 1.1 What is fully feasible, locally, with official APIs

| Capability | How | Notes |
|---|---|---|
| Gallery image selection | Android Photo Picker (via `expo-image-picker`, which uses it on Android 11+ / Play-services backport) | No storage permission needed. Returned URIs are temporary, so we copy the image into app storage (§5.3). |
| Full-screen, edge-to-edge, immersive | `WindowInsetsControllerCompat.hide(systemBars())` + `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` | Edge-to-edge is mandatory from targetSdk 35. A small Kotlin module gives us exact control. |
| Keep screen awake | `FLAG_KEEP_SCREEN_ON` on the window (`expo-keep-awake`) | No `WAKE_LOCK` permission needed. It applies only while the dashboard is in the foreground, which is the behaviour we want. |
| Portrait + landscape | Unlocked orientation on the dashboard; layout from `useWindowDimensions` | Android 16 ignores orientation locks on large screens (sw ≥ 600dp), so every screen must work in both orientations anyway. |
| LRC import, parsing, sync | `expo-document-picker` + our own TypeScript parser and sync engine | Pure TS, fully unit-testable. |
| Local audio playback | `react-native-track-player` (Media3/ExoPlayer under the hood) | Provides MediaSession, a foreground service, audio focus, interruption handling and notification controls. |
| Presets / prefs | MMKV (prefs), SQLite (presets, image library, lyrics library) | No backend needed. |

### 1.2 Music provider reality check

**Key finding: one official Android API covers most external players.**
`MediaSessionManager.getActiveSessions()` with a `NotificationListenerService` grant lets us read **title, artist, album, duration, play state and playback position** from any app that publishes a MediaSession: Spotify, YouTube Music, Apple Music, Poweramp and others. It also lets us send **play, pause, next, previous and seek** through `TransportControls`. It is a documented platform API, needs no third-party developer account, and is how most Android "now playing" and lyrics-overlay apps work.

Caveats, which the app will show to the user:
- The user must grant Notification Access in system settings. The app explains why on a dedicated screen.
- Position accuracy depends on how well the other app reports `PlaybackState`. We extrapolate with `position + (now − lastPositionUpdateTime) × speed` and resync on every state change. Most major players report well. Some report seek updates late.
- Google Play requires a prominent disclosure and a justified use case for notification-listener access **[verify current Play policy at submission time]**.
- We only *read* media metadata. We never read notification content beyond the media session.

So the provider model becomes:

| Provider | Capability set (what we will actually claim) | MVP? |
|---|---|---|
| **Local files** | Full: play, pause, seek, next, previous, queue, metadata, exact position | ✅ Phase 4 |
| **System media (any player)** via MediaSession listener | Read metadata and position; play, pause, next, previous; seek only if the session advertises `ACTION_SEEK_TO`. No audio access. | ✅ Phase 4 |
| **Spotify (direct SDK)** | Spotify App Remote SDK (Android): player state, position, controls in the Spotify app. Web API: `/me/player`. | ⚠️ Deferred (see below) |
| **YouTube Music (direct)** | **No public playback or state API exists.** The YouTube Data API does not expose YT Music playback. Embedding the IFrame player while hiding or overlaying it, or playing it in the background, breaks YouTube's API terms. | ❌ Only via System media |

**Spotify, specifically:**
1. **No lyrics.** Spotify's public APIs provide no lyrics, synced or not.
2. **Sync policy risk.** Spotify's Developer Policy has a clause prohibiting synchronising Spotify sound recordings with visual media **[verify exact current wording]**. Timed lyrics over a photo running from a Spotify-API integration could plausibly fall under it. This needs a legal read before a *Spotify-branded* integration displays synced lyrics.
3. **Access restrictions.** New Spotify apps start in development mode, limited to a small allowlist of users. Extended quota has been restricted to established organisations since 2025 **[verify current thresholds]**. Playback control generally requires Spotify Premium.
4. **Recommendation:** Do not ship a Spotify SDK integration in the MVP. Spotify users are covered by the **System media** provider. That provider uses Android's own MediaSession, so the app holds no Spotify developer agreement and uses no Spotify branding, and the lyrics come from the user's own LRC files. The UI will say "Now playing from Spotify", detected from the session's package name, and will not claim a Spotify partnership. A direct SDK provider can be added later behind the same interface if it turns out to be worth the review burden.

### 1.3 Lyrics sources

| Source | Status |
|---|---|
| User-imported `.lrc` / `.txt` | ✅ MVP. The user supplies the file and stores it locally. |
| Local lyrics library (SQLite) with track matching | ✅ MVP. Matches on normalised `artist + title` and checks duration within a tolerance. |
| Embedded lyrics in local audio files (ID3 `USLT`/`SYLT`) | Phase 4 nice-to-have |
| Licensed provider (e.g. Musixmatch commercial API) | Future. Needs a contract, and probably a backend to keep the API key safe. |
| Crowd-sourced databases (e.g. LRCLIB) / web scraping | ❌ Not used. Licensing of the content is unclear, and the brief rules this out. |

### 1.4 iOS / iPadOS (both platforms are in scope)

Android remains the primary MVP platform. Every module is built cross-platform from day 1, and iOS ships with the same lyrics, image and customisation feature set.

**Platform parity (non-music features):**

| Capability | Android | iOS |
|---|---|---|
| Photo selection | Photo Picker | `PHPickerViewController` (no library permission needed), same `expo-image-picker` API |
| **HEIC photos** | Rare | **The default iPhone camera format.** It must be supported: convert to JPEG on import. The "JPG/PNG/WebP only" list in the brief is not enough on iOS. |
| Full-screen | Immersive mode (hide system bars) | Hide the status bar and auto-hide the home indicator (`prefersHomeIndicatorAutoHidden`). iOS has no truly "immersive" mode: the home indicator fades but can't be removed. |
| Keep awake | `FLAG_KEEP_SCREEN_ON` | `UIApplication.isIdleTimerDisabled` (same `expo-keep-awake` API) |
| Orientation | Free rotation | Free rotation; iPad Split View / Stage Manager means the window size can change at any time, so layout keys off the window, not the screen |
| Background audio (local files) | Foreground service | `UIBackgroundModes: audio` + `AVAudioSession` (handled by `react-native-track-player`) |
| Interruptions (calls, Siri) | Audio focus | `AVAudioSession` interruption notifications (same library) |

**Music providers on iOS: the big difference.**
iOS has **no equivalent** of Android's system-wide media-session reading. An app can see only its own now-playing state, plus the system Music app. So on iOS:

| Provider | iOS capability | MVP? |
|---|---|---|
| **Local files** (imported via Files app) | Full, same as Android | ✅ |
| **Apple Music / Music app** | `MPMusicPlayerController.systemMusicPlayer` / MusicKit `SystemMusicPlayer`: read track, state and `playbackTime`; play, pause, skip, seek. Needs the Apple Music usage permission. For catalog (non-library) tracks, metadata completeness varies by API **[verify on device]**. Seeks fire no notification, so we re-read the position every ~2 s while playing (cheap). | ✅ |
| **Spotify** | Only through Spotify's own iOS SDK / Web API, with the same policy and quota issues as §1.2 | ⚠️ Deferred |
| **YouTube Music** | **Not possible.** No API, and iOS blocks reading other apps' playback. | ❌ |

**Consequence:** on iPhone, Spotify and YouTube Music users get **no synced lyrics** in the MVP. They can still use the app as a photo frame with plain lyrics they scroll themselves. If Spotify support on iOS is a must-have, a Spotify SDK integration needs a policy/legal review and quota approval, and becomes a Phase 4 work item for *both* platforms.

**Build & tooling constraints (developer is on Windows):**
- iOS apps can't be compiled on Windows. We use **EAS Build** (Expo's cloud build service) for iOS, which is another reason to choose Expo.
- Installing on a real iPhone, or using TestFlight, requires an **Apple Developer Program** membership (paid, yearly).
- There's no iOS Simulator on Windows. iOS testing happens on a physical device via an EAS internal-distribution build or TestFlight.
- duet's phone tools drive Android over adb only. **iOS QA is manual** (a checklist plus screenshots) unless a Mac is available later.

### 1.5 React Native limitations and how we handle them

| Limitation | Mitigation |
|---|---|
| JS-thread jank would stutter lyric animation | Lyrics animate on the UI thread with Reanimated shared values. The JS side only updates the *current line index*, a few times per minute. |
| Polling playback position every frame drains battery | The sync engine computes the time of the *next* line change and sets one timer. There is no per-frame loop when nothing moves. |
| Huge gallery photos (50 MP) cause OOM and slow decodes | On import, downscale to a derivative about 1.25 × the screen's longest side, store it in app files, and render it with `expo-image`. |
| Blur over a large image is expensive | The blurred "contain" backdrop is a tiny pre-rendered downscale (about 64 px) stretched with a blur radius. It is never a live blur of the full image. |
| Immersive mode, notification listener, MediaSession reading | Small Kotlin modules written with the Expo Modules API. |
| iOS home indicator, Apple Music player state | Small Swift modules, using the same Expo Modules API and the same TS interface |

---

## 2. Technology decisions

| Concern | Choice | Why |
|---|---|---|
| Framework | **React Native + TypeScript (strict) on Expo SDK, using development builds / prebuild** | This is the setup the RN docs recommend. Config plugins keep the Android config reproducible. The Expo Modules API is the cleanest way to write the Kotlin modules. This is *not* Expo Go: we ship native code. |
| Navigation | Expo Router (file-based, on React Navigation) | Typed routes. Supports modal sheets for the dashboard controls. |
| State | Zustand (UI and session state) + MMKV persistence | Small, selector-based, so components re-render only on the slices they use. |
| Animation / gestures | Reanimated 3 + Gesture Handler | Animations and gestures run on the UI thread: lyrics, drag-to-position, pinch-zoom on the image. |
| Images | `expo-image-picker` (Photo Picker), `expo-image` (render, blur, caching), `expo-image-manipulator` (crop and downscale) | |
| Files | `expo-document-picker`, `expo-file-system` | LRC and audio import |
| Storage | `react-native-mmkv` (prefs), `expo-sqlite` (presets, images, lyrics) | |
| Audio (Phase 4) | `react-native-track-player` | MediaSession, foreground service, audio focus |
| Native | Expo modules, each with a Kotlin (Android) and a Swift (iOS) side: `afterglow-immersive`; `afterglow-media-sessions` (Android only, Phase 4); `afterglow-apple-music` (iOS only, Phase 4) | One TS interface per module; platform-only modules report `unavailable` on the other OS |
| Builds | Local Gradle for Android; **EAS Build** for iOS | No Mac needed |
| Tests | Jest (parser and sync engine, 100% of their edge cases), React Native Testing Library, duet for on-device QA | |

---

## 3. Architecture

### 3.1 Layers

```
┌───────────────────────────── UI (screens / components) ─────────────────────────────┐
│ Onboarding · Home · Dashboard · Customize · Gallery · Settings                       │
└───────────────▲───────────────────────────────▲──────────────────────────────────────┘
                │ hooks (usePlayback, useLyrics, useDisplayConfig, useBackground)
┌───────────────┴──────────── Application state (Zustand stores) ──────────────────────┐
│ playbackStore · lyricsStore · displayStore · backgroundStore · settingsStore         │
└───────▲──────────────────▲───────────────────▲────────────────────▲──────────────────┘
        │                  │                   │                    │
┌───────┴───────┐ ┌────────┴────────┐ ┌────────┴────────┐ ┌─────────┴────────┐
│ Music module  │ │ Lyrics engine   │ │ Image module    │ │ Storage module   │
│ MusicProvider │ │ parser · sync   │ │ import · derive │ │ MMKV · SQLite    │
│ registry      │ │ LyricsSource    │ │ library · fit   │ │ repositories     │
└───────▲───────┘ └─────────────────┘ └─────────────────┘ └──────────────────┘
        │
┌───────┴─────────────── Native (Kotlin, Expo Modules) ────────────────────────────────┐
│ afterglow-immersive · afterglow-media-sessions · track-player (Media3)               │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

**The decoupling rule:** the lyrics engine never imports anything from `services/music`. Both talk only through a neutral `PlaybackSnapshot`.

### 3.2 Core contracts

```ts
// types/playback.ts
export interface TrackInfo {
  id: string;               // provider-scoped id
  title: string;
  artist: string;
  album?: string;
  durationMs?: number;
  sourceApp?: string;       // e.g. "com.spotify.music" (System media provider)
}

export interface PlaybackSnapshot {
  track: TrackInfo | null;
  state: 'playing' | 'paused' | 'buffering' | 'stopped';
  positionMs: number;       // position at `capturedAt`
  capturedAt: number;       // monotonic ms (performance.now / SystemClock.elapsedRealtime)
  rate: number;             // 1.0 normally
}

// services/music/MusicProvider.ts
export type ProviderCapability =
  | 'readMetadata' | 'readPosition' | 'play' | 'pause'
  | 'next' | 'previous' | 'seek' | 'volume' | 'queue';

export interface MusicProvider {
  readonly id: 'local' | 'system' /* Android */ | 'appleMusic' /* iOS */ | (string & {});
  readonly platforms: ReadonlyArray<'android' | 'ios'>; // the registry hides providers unsupported on this OS
  readonly displayName: string;
  capabilities(): ReadonlySet<ProviderCapability>; // can change at runtime (e.g. seek)
  availability(): Promise<'ready' | 'needsPermission' | 'unavailable'>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  subscribe(listener: (s: PlaybackSnapshot) => void): () => void;
  play?(): Promise<void>;
  pause?(): Promise<void>;
  next?(): Promise<void>;
  previous?(): Promise<void>;
  seekTo?(ms: number): Promise<void>;
}

// services/lyrics/types.ts
export interface LyricLine { timeMs: number; text: string; words?: { timeMs: number; text: string }[] }
export type Lyrics =
  | { kind: 'synced'; lines: LyricLine[]; offsetMs: number; meta: Record<string, string> }
  | { kind: 'plain'; lines: string[] };

export interface LyricsSource {
  id: string;
  find(track: TrackInfo): Promise<Lyrics | null>;
}
```

The UI renders controls **from `capabilities()`**, so it is impossible to show a button a provider can't honour. That is the structural guarantee behind acceptance criterion 16.

### 3.3 Lyrics sync engine (Phase 2, designed now)

- `estimatePosition(snapshot, now) = snapshot.positionMs + (state === 'playing' ? (now − capturedAt) × rate : 0) + userOffsetMs + fileOffsetMs`
- `indexAt(lines, pos)`: a binary search over the sorted `timeMs`.
- Scheduling: after each index change, set **one** timeout for `lines[i+1].timeMs − pos`. Any new snapshot (seek, pause, track change) cancels the timer and reschedules it.
- The output is a single `currentIndex` written to a Reanimated shared value. Line transitions (translateY, opacity, highlight colour) run entirely on the UI thread.
- Manual mode: a user scroll gesture sets `manualUntil = now + 5s` (configurable). While it is active, auto-follow is suspended.
- Offset adjustment: ±100 ms and ±500 ms steps, saved per track in SQLite.

**LRC parser edge cases (all unit-tested):** multiple timestamps on one line (`[00:12.00][01:30.00]chorus`); `mm:ss`, `mm:ss.xx` and `mm:ss.xxx`; minutes > 59; `[offset:+/-ms]` and `[ar:] [ti:] [al:] [length:]` tags; enhanced word timing `<mm:ss.xx>`; blank lines kept as instrumental gaps; unsorted input; BOM and CRLF; lines with no timestamp (the file falls back to plain lyrics if none parse); garbage input, which returns a typed error and never throws to the UI.

### 3.4 Module breakdown → folders

```
src/app/                      # Expo Router routes (thin: compose screens, no logic)
  _layout.tsx
  index.tsx                   # redirects → onboarding | home
  onboarding.tsx
  home.tsx
  dashboard.tsx
  customize.tsx
  gallery.tsx
  settings/(index|music|lyrics).tsx
src/
  components/
    common/                   # Button, IconButton, Slider, Sheet, EmptyState, Toast
    dashboard/                # BackgroundLayer, ControlsOverlay, ClockWidget, TrackInfo
    lyrics/                   # LyricsOverlay, LyricLineView (Phase 2)
    customization/            # DraggableLyricsFrame, FontPicker, ColorPicker (Phase 3)
  screens/                    # screen bodies used by app/ routes
  services/
    images/                   # importImage, deriveImage, imageLibrary, fitMath
    lyrics/parser/            # parseLrc (Phase 2)
    lyrics/synchronization/   # syncEngine (Phase 2)
    lyrics/providers/         # importedLrcSource, localLibrarySource
    music/providers/          # localProvider, systemMediaProvider (Phase 4)
    music/playback/           # providerRegistry, snapshot utils
    storage/                  # mmkv.ts, db.ts, migrations/, repositories/
  hooks/                      # useImmersive, useAutoHide, useOrientation, useBackground
  store/                      # zustand stores
  types/  utils/  constants/  theme/
modules/
  afterglow-immersive/        # Expo module: Kotlin (system bars, cutout) + Swift (status bar, home indicator)
  afterglow-media-sessions/   # Expo module, Android only: NotificationListener + MediaSession (Phase 4)
  afterglow-apple-music/      # Expo module, iOS only: system Music player state + controls (Phase 4)
docs/
```

### 3.5 Data model (SQLite)

```sql
images(id TEXT PK, original_name TEXT, file_uri TEXT, thumb_uri TEXT, blur_uri TEXT,
       width INT, height INT, fit TEXT, transform_json TEXT, last_used_at INT, created_at INT)
presets(id TEXT PK, name TEXT, config_json TEXT, created_at INT, updated_at INT)
lyrics(id TEXT PK, title TEXT, artist TEXT, norm_key TEXT, duration_ms INT,
       kind TEXT, raw TEXT, offset_ms INT DEFAULT 0, created_at INT)
-- MMKV: onboardingDone, activeImageId, activePresetId, activeProviderId, autoHideMs, ...
```

Migrations are versioned from day 1, so a backend sync layer can be added later without reshaping the data.

---

## 4. Screen flow

```
          first launch
 ┌────────────┐      ┌──────────────────────────────────────────────┐
 │ Onboarding │ ───▶ │                    Home                      │
 └────────────┘      │  [Start Display]  background preview         │
                     │  Background ▸  Music source ▸  Customize ▸   │
                     │  Recent images row          Settings ⚙       │
                     └──┬──────────┬───────────┬──────────┬─────────┘
                        │          │           │          │
             ┌──────────▼──┐  ┌────▼─────┐ ┌───▼──────┐ ┌─▼────────────────┐
             │  Dashboard  │  │ Gallery  │ │Customize │ │ Settings          │
             │ (immersive) │  │ pick/crop│ │live prev.│ │ ├ Music sources   │
             └──────┬──────┘  │ recents  │ │ presets  │ │ ├ Lyrics library  │
                    │ tap     └──────────┘ └──────────┘ │ └ Display / About │
             ┌──────▼─────────────────────┐             └───────────────────┘
             │ Controls overlay (auto-hide)│
             │ play/pause/next · track info│
             │ quick sheets: Background ·  │──▶ sheets reuse Gallery / Customize
             │ Lyrics offset · Style · Exit│    components without leaving the
             └────────────────────────────┘    dashboard (music keeps playing)
```

Dashboard states: **no image** (gradient plus a "Choose a photo" CTA), **image + no playback** (a clean frame with an optional clock), **playing + no lyrics** (track info and a "Add lyrics" action in the controls), **playing + plain lyrics** (static, manually scrollable), **playing + synced** (the full experience).

---

## 5. Phase 1 — Foundation & UI: implementation plan

**Goal:** a running Android dev build where the user can onboard, pick a photo, and see it fill the screen in an immersive, always-awake dashboard in both orientations, with fit modes and pan/zoom saved between launches. There is no lyrics or music UI yet, except honest "coming in a later phase" states that are *not* presented as working.

### 5.1 Steps

| # | Task | Done when |
|---|---|---|
| 1 | Scaffold: `create-expo-app` (TypeScript), strict `tsconfig` (`strict`, `noUncheckedIndexedAccess`), ESLint + Prettier, path aliases `@/` | `tsc --noEmit` and lint are clean |
| 2 | Native config via `app.config.ts`. **Android:** package id, `minSdk 26`, `targetSdk 35+`, edge-to-edge, `screenOrientation: default`, Photo Picker backport manifest entry. **iOS:** bundle id, all orientations incl. iPad, `requireFullScreen: false`, photo-library usage strings, `eas.json` with a `development` profile | `npx expo run:android` launches on a device; an EAS iOS development build installs on an iPhone |
| 3 | Theme tokens (dark config UI): colour, spacing, radius, type scale, motion durations | Tokens used everywhere; no hard-coded colours in screens |
| 4 | Storage: MMKV wrapper + SQLite open/migrate + `imageRepository` | Unit tests for repository round-trips |
| 5 | Navigation: Expo Router layout; `index` redirects on `onboardingDone` | Fresh install → onboarding; later launches → home |
| 6 | Onboarding: one or two screens, value proposition "Turn your phone into your personal music frame.", "Choose a photo" / "Skip" | No account; skipping works |
| 7 | Image import pipeline: Photo Picker → copy into `documentDirectory/images/` → derive display (long side ≈ 1.25 × screen max, capped at 2560 px), thumb (≈ 256 px), blur seed (≈ 64 px) → DB row | A 50 MP photo imports without OOM; JPG, PNG, WebP **and HEIC** work (HEIC converted to JPEG); EXIF orientation respected |
| 8 | `BackgroundLayer`: `cover`, `contain`, `blurred` modes; `transform {scale, tx, ty}` applied in normalised coordinates so it survives rotation | Same framing after rotate; no reload flicker (memoised source) |
| 9 | Adjust mode: pinch-zoom + pan (Gesture Handler + Reanimated), clamp so `cover` never shows edges; Save / Reset | Transform persists across app restarts |
| 10 | **First try built-ins** (Expo SDK 58): Stack screen options `statusBarHidden`, `navigationBarHidden` (Android) and `autoHideHomeIndicator` (iOS), plus `expo-navigation-bar` `setHidden()`. Write the native module below **only if** these fail the "Done when" check (e.g. bars don't stay hidden after focus changes). `afterglow-immersive` module: `enter()`, `exit()`. Kotlin: hide system bars, cutout `shortEdges`, re-apply on focus regain. Swift: hide status bar, auto-hide home indicator, defer system edge gestures | Android: bars hidden, swipe reveals them transiently. iOS: status bar gone, home indicator fades. Both restore on exit |
| 11 | Dashboard: immersive + `useKeepAwake` + orientation unlocked + tap to toggle the controls overlay + auto-hide timer (default 4 s, configurable) + fade (200–250 ms ease-out) | Criteria 2, 11, 12, 13, 14 verified on device |
| 12 | Home: hero preview of the active background, Start Display, Background, Customize (disabled with "Phase 3" label), Music source ("Not connected" state), recent images row, Settings | Plain, works in landscape |
| 13 | Gallery: grid of imported images, set active, remove (deletes files and the row), "Add photo"; changing the image while the dashboard is open swaps with a crossfade | Removing the active image falls back to the empty state, no crash |
| 14 | Edge cases: no image; picker cancelled; corrupt or unsupported file; stored file missing (re-validate on load); low storage on copy | Each has an empty or error state with a next action |
| 15 | QA pass with duet on a real Android device: portrait/landscape, tall/wide/square images, background/foreground, rotation during adjust, screenshots in report | duet HTML report attached |
| 16 | iOS QA on a physical iPhone (and iPad if available) via the EAS dev build: same checklist plus HEIC import, home-indicator hiding, iPad Split View resize | Manual checklist with screenshots (duet can't drive iOS) |

### 5.2 Phase 1 acceptance (subset of §13 criteria)
1 ✔ select a photo · 2 ✔ fills the screen · 3 ✔ fit modes + positioning · 11 ✔ auto-hide · 12 ✔ tap to reveal · 13 ✔ stays awake · 14 ✔ portrait + landscape · 15 ✔ no backend.

### 5.3 Why images are copied rather than referenced
Photo Picker URIs grant temporary read access. Persistable grants exist but break if the user deletes the photo, and they force a full-resolution decode on every launch. Copying a screen-sized derivative into app-private storage makes "remember the previous image" reliable, makes "image removed from gallery" a non-issue, and cuts decode cost and memory. The trade-off is disk use (about 1–3 MB per image), which is visible and manageable in Gallery.

### 5.4 Design process for Phase 1 screens
Before any screen code is written: `mobile-ui-psychology` (structure and trust map for onboarding/home), then `impeccable` / `emil-design-eng` for craft, then `animate-expo` for the controls fade and image crossfade. Direction: cinematic dark UI, one accent colour, a display serif for the brand and lyric defaults paired with a neutral sans for controls. The dashboard has no UI chrome at rest.

---

## 6. Later phases: key risks to watch

| Phase | Risk | Plan |
|---|---|---|
| 2 Lyrics | Sync drift on long tracks | Resync on every snapshot; drift test against local playback over 5+ minutes |
| 3 Customize | Drag position breaks on rotation | Store the position as a normalised anchor (0–1) plus alignment, not pixels; per-orientation override optional |
| 4 Music | Players that report position poorly through MediaSession | Show a "sync quality" hint and lean on the manual offset; detect stale `lastPositionUpdateTime` |
| 4 Music | Play policy on notification-listener access | Prominent disclosure screen; feature is optional; local playback works without it |
| 4 Music | iOS users of Spotify / YouTube Music get no synced lyrics | Set the expectation in onboarding and on the Music sources screen; decide on a Spotify SDK integration after a policy review |
| 6 Release | App Store review of the Apple Music permission and background-audio use | Request the Apple Music permission only when the user picks that source; background audio only while local playback is active |
| 5 Immersive | OLED burn-in on a static frame | Shift lyrics by 1–4 dp every ~3 min (random walk, animated over 2 s); optional dim after N min of pause |
| 5 Battery | Always-on display | Zero per-frame work when idle; no live blur; clock ticks once per minute |

---

## 7. Implementation status

| Phase | State | Notes |
|---|---|---|
| 1 Foundation & UI | ✅ Done | Onboarding, Home, Display, photo import; Windows long-path build fix (`plugins/`) |
| 2 Lyrics engine | ✅ Done | `services/lyrics`: parser, sync (single timer, no per-frame loop), library, per-song offset |
| 3 Customization | ✅ Done | Customize screen: drag, typography, colour, shadow, backdrop, spacing, width; Synced / Highlighted / Manual modes; photo fit, pinch-zoom, pan, brightness, blur; built-in and saved presets |
| 4 Music | ✅ Android · ⚠️ iOS | Local files (both platforms); Android now-playing via `modules/afterglow-media-sessions`. Apple Music module not built; Spotify SDK deliberately not integrated (§1.2) |
| 5 Immersive | ✅ Done | Auto-hide (configurable), tap to reveal, keep-awake, hidden system bars, clock/date, OLED burn-in drift, last song restored on launch |
| 6 Testing & release | ⚠️ Partial | 51 unit tests; Android emulator and OnePlus QA with duet. Not done: iOS device run, real Spotify/YouTube Music session, release signing |

### Decisions made during implementation
- **Photo framing** is stored per photo as zoom 1–4 plus pan −1..1 of the room the zoom leaves (`services/display/framing.ts`), so it survives rotation and different screen sizes.
- **Lyrics position** is stored as fractions (block centre x, block bottom y) and rendered as a transform driven by shared values, so dragging runs on the UI thread and never jumps on release. The block is clamped inside the frame and below the clock.
- **Display style** lives in MMKV (`display.style.v1`) and is sanitised on read; saved presets live in SQLite (migration v3).
- The image import copies screen-sized derivatives into app storage (§5.3), so removing a photo from the gallery never breaks the frame.

