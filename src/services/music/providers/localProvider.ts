import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';

import { trackRepository } from '@/services/storage/repositories/trackRepository';
import type { LocalTrack } from '@/types/music';
import { IDLE_SNAPSHOT, type PlaybackSnapshot } from '@/types/playback';

import type { Capability, MusicProvider, ProviderState } from '../types';

const CAPS: readonly Capability[] = ['playPause', 'next', 'previous', 'seek'];

/**
 * Plays audio files imported into the app (expo-audio: background playback,
 * lock-screen / notification controls, audio focus and interruptions).
 */
class LocalProvider implements MusicProvider {
  readonly id = 'local' as const;
  private player: AudioPlayer | null = null;
  private queue: LocalTrack[] = [];
  private index = -1;
  private listeners = new Set<(s: ProviderState) => void>();
  private state: ProviderState = { snapshot: IDLE_SNAPSHOT, capabilities: [], sourceLabel: null };
  private audioModeReady = false;

  get currentTrack(): LocalTrack | null {
    return this.queue[this.index] ?? null;
  }

  subscribe(listener: (s: ProviderState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  async playQueue(tracks: LocalTrack[], startIndex: number): Promise<void> {
    await this.ensureAudioMode();
    this.queue = tracks;
    this.load(startIndex, true);
  }

  /** Load a queue without playing (restoring the last song after a restart). */
  async prepareQueue(tracks: LocalTrack[], startIndex: number): Promise<void> {
    await this.ensureAudioMode();
    this.queue = tracks;
    this.load(startIndex, false);
  }

  private async ensureAudioMode(): Promise<void> {
    if (!this.audioModeReady) {
      await setAudioModeAsync({
        shouldPlayInBackground: true,
        playsInSilentMode: true,
        interruptionMode: 'doNotMix', // required for lock-screen controls
      });
      this.audioModeReady = true;
    }
  }

  async play(): Promise<void> {
    this.player?.play();
  }
  async pause(): Promise<void> {
    this.player?.pause();
  }
  async next(): Promise<void> {
    if (this.index < this.queue.length - 1) this.load(this.index + 1, true);
  }
  async previous(): Promise<void> {
    const p = this.player;
    // Like most players: restart the song unless we're near its start.
    if (p && p.currentTime > 3) await p.seekTo(0);
    else if (this.index > 0) this.load(this.index - 1, true);
    else await p?.seekTo(0);
  }
  async seekTo(positionMs: number): Promise<void> {
    await this.player?.seekTo(positionMs / 1000);
  }

  /** Stop and release lock-screen controls (e.g. when switching sources). */
  stop(): void {
    this.player?.pause();
    this.player?.clearLockScreenControls();
    this.publish({ ...IDLE_SNAPSHOT, capturedAt: performance.now() }, []);
  }

  private ensurePlayer(): AudioPlayer {
    if (!this.player) {
      this.player = createAudioPlayer(null, { updateInterval: 1000 });
      this.player.addListener('playbackStatusUpdate', (s) => this.onStatus(s));
    }
    return this.player;
  }

  private load(i: number, autoplay: boolean): void {
    const track = this.queue[i];
    if (!track) return;
    this.index = i;
    const p = this.ensurePlayer();
    p.replace({ uri: track.fileUri });
    if (autoplay) p.play();
    p.setActiveForLockScreen(true, { title: track.title, artist: track.artist ?? undefined });
    this.publish(
      {
        track: this.trackInfo(track),
        state: 'buffering',
        positionMs: 0,
        capturedAt: performance.now(),
        rate: 1,
      },
      CAPS,
    );
  }

  private onStatus(s: AudioStatus): void {
    const track = this.currentTrack;
    if (!track) return;
    if (s.didJustFinish) {
      if (this.index < this.queue.length - 1) {
        this.load(this.index + 1, true);
      } else {
        this.publish(
          {
            track: this.trackInfo(track),
            state: 'stopped',
            positionMs: 0,
            capturedAt: performance.now(),
            rate: 1,
          },
          CAPS,
        );
      }
      return;
    }
    if (s.duration > 0 && track.durationMs === null) {
      track.durationMs = Math.round(s.duration * 1000);
      trackRepository.setDuration(track.id, track.durationMs);
    }
    this.publish(
      {
        track: this.trackInfo(track),
        state: s.playing ? 'playing' : s.isBuffering ? 'buffering' : 'paused',
        positionMs: s.currentTime * 1000,
        capturedAt: performance.now(),
        rate: s.playbackRate > 0 ? s.playbackRate : 1,
      },
      CAPS,
    );
  }

  private trackInfo(t: LocalTrack) {
    return {
      id: t.id,
      title: t.title,
      artist: t.artist,
      album: null,
      durationMs: t.durationMs,
      sourceApp: null,
    };
  }

  private publish(snapshot: PlaybackSnapshot, capabilities: readonly Capability[]): void {
    this.state = { snapshot, capabilities, sourceLabel: 'This phone' };
    for (const l of this.listeners) l(this.state);
  }
}

export const localProvider = new LocalProvider();
