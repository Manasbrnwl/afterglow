export interface LocalTrack {
  id: string;
  title: string;
  artist: string | null;
  fileUri: string;
  durationMs: number | null;
  createdAt: number;
}

export interface StoredLyrics {
  id: string;
  trackKey: string;
  title: string;
  artist: string | null;
  raw: string;
  userOffsetMs: number;
  createdAt: number;
}
