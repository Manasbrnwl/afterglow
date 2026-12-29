import { Platform } from 'react-native';
import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export interface NativeSessionSnapshot {
  packageName: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  durationMs: number | null;
  state: 'playing' | 'paused' | 'buffering' | 'stopped';
  /** Position at the moment the snapshot was taken on the native side. */
  positionMs: number;
  rate: number;
  canPlayPause: boolean;
  canNext: boolean;
  canPrevious: boolean;
  canSeek: boolean;
}

interface NativeModuleShape {
  hasAccess(): boolean;
  openAccessSettings(): void;
  start(): NativeSessionSnapshot | null;
  stop(): void;
  getSnapshot(): NativeSessionSnapshot | null;
  play(): Promise<void>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seekTo(positionMs: number): Promise<void>;
  addListener(
    event: 'onChange',
    listener: (e: { snapshot: NativeSessionSnapshot | null }) => void,
  ): EventSubscription;
}

/** Null on iOS (no equivalent API) or if the native module isn't linked. */
export const MediaSessions: NativeModuleShape | null =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeModuleShape>('AfterglowMediaSessions')
    : null;
