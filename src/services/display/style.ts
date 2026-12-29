import type {
  DisplayPreset,
  DisplayStyle,
  FramePrefs,
  LyricAlign,
  LyricFont,
  LyricMode,
  LyricStyle,
  LyricWeight,
  PhotoStyle,
} from '@/types/display';

export const LIMITS = {
  x: [0, 1],
  y: [0.1, 1],
  width: [0.4, 1],
  scale: [0.6, 1.8],
  opacity: [0.3, 1],
  shadow: [0, 1],
  backdrop: [0, 0.8],
  lineSpacing: [1.1, 2],
  upcoming: [0, 5],
  rotation: [-180, 180],
  brightness: [0.3, 1],
  blur: [0, 1],
} as const satisfies Record<string, readonly [number, number]>;

export const AUTO_HIDE_OPTIONS = [3000, 4000, 6000, 10000] as const;

export const SWATCHES = [
  { value: '#F4F1EC', name: 'Warm white' },
  { value: '#FFFFFF', name: 'White' },
  { value: '#F2B880', name: 'Glow' },
  { value: '#FFD6A5', name: 'Peach' },
  { value: '#BDE0FE', name: 'Sky' },
  { value: '#CDB4DB', name: 'Lilac' },
  { value: '#B9FBC0', name: 'Mint' },
  { value: '#17151C', name: 'Ink' },
] as const;

export const DEFAULT_LYRICS: LyricStyle = {
  x: 0.5,
  y: 0.84,
  width: 0.86,
  align: 'left',
  font: 'serif',
  weight: 'bold',
  scale: 1,
  color: '#F4F1EC',
  opacity: 1,
  shadow: 0.6,
  backdrop: 0,
  lineSpacing: 1.35,
  upcoming: 2,
  mode: 'synced',
  rotation: 0,
};

export const DEFAULT_PHOTO: PhotoStyle = { brightness: 1, blur: 0 };

export const DEFAULT_STYLE: DisplayStyle = { lyrics: DEFAULT_LYRICS, photo: DEFAULT_PHOTO };

export const DEFAULT_FRAME: FramePrefs = {
  clock: false,
  trackInfo: false,
  burnIn: true,
  autoHideMs: 4000,
};

export const BUILT_IN_PRESETS: readonly DisplayPreset[] = [
  { id: 'builtin:classic', name: 'Classic', builtIn: true, style: DEFAULT_STYLE },
  {
    id: 'builtin:poster',
    name: 'Poster',
    builtIn: true,
    style: {
      lyrics: {
        ...DEFAULT_LYRICS,
        x: 0.5,
        y: 0.62,
        align: 'center',
        font: 'sans',
        weight: 'bold',
        scale: 1.2,
        upcoming: 1,
        shadow: 0.3,
        backdrop: 0.45,
      },
      photo: { brightness: 0.85, blur: 0 },
    },
  },
  {
    id: 'builtin:quiet',
    name: 'Quiet',
    builtIn: true,
    style: {
      lyrics: {
        ...DEFAULT_LYRICS,
        y: 0.92,
        font: 'serifItalic',
        weight: 'regular',
        scale: 0.8,
        opacity: 0.85,
        upcoming: 0,
        shadow: 0.4,
      },
      photo: DEFAULT_PHOTO,
    },
  },
  {
    id: 'builtin:cinema',
    name: 'Cinema',
    builtIn: true,
    style: {
      lyrics: {
        ...DEFAULT_LYRICS,
        x: 0.5,
        y: 0.9,
        align: 'center',
        font: 'serif',
        weight: 'regular',
        scale: 0.95,
        upcoming: 1,
        shadow: 1,
        color: '#FFD6A5',
      },
      photo: { brightness: 0.7, blur: 0 },
    },
  },
  {
    id: 'builtin:page',
    name: 'Page',
    builtIn: true,
    style: {
      lyrics: {
        ...DEFAULT_LYRICS,
        y: 0.88,
        mode: 'highlighted',
        upcoming: 3,
        scale: 0.85,
        backdrop: 0.35,
      },
      photo: { brightness: 0.9, blur: 0.25 },
    },
  },
];

export function clamp(v: number, [min, max]: readonly [number, number]): number {
  'worklet';
  return Math.min(max, Math.max(min, v));
}

const num = (v: unknown, fallback: number, range: readonly [number, number]) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, range) : fallback;
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  typeof v === 'string' && (options as readonly string[]).includes(v) ? (v as T) : fallback;
const hex = (v: unknown, fallback: string) =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;

const FONTS: readonly LyricFont[] = ['serif', 'serifItalic', 'sans'];
const WEIGHTS: readonly LyricWeight[] = ['regular', 'bold'];
const ALIGNS: readonly LyricAlign[] = ['left', 'center', 'right'];
const MODES: readonly LyricMode[] = ['synced', 'highlighted', 'manual'];

/** Repairs anything read from storage so a bad value can never break the display. */
export function sanitizeStyle(input: unknown): DisplayStyle {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const l = (o.lyrics && typeof o.lyrics === 'object' ? o.lyrics : {}) as Record<string, unknown>;
  const p = (o.photo && typeof o.photo === 'object' ? o.photo : {}) as Record<string, unknown>;
  const d = DEFAULT_LYRICS;
  return {
    lyrics: {
      x: num(l.x, d.x, LIMITS.x),
      y: num(l.y, d.y, LIMITS.y),
      width: num(l.width, d.width, LIMITS.width),
      align: oneOf(l.align, ALIGNS, d.align),
      font: oneOf(l.font, FONTS, d.font),
      weight: oneOf(l.weight, WEIGHTS, d.weight),
      scale: num(l.scale, d.scale, LIMITS.scale),
      color: hex(l.color, d.color),
      opacity: num(l.opacity, d.opacity, LIMITS.opacity),
      shadow: num(l.shadow, d.shadow, LIMITS.shadow),
      backdrop: num(l.backdrop, d.backdrop, LIMITS.backdrop),
      lineSpacing: num(l.lineSpacing, d.lineSpacing, LIMITS.lineSpacing),
      upcoming: Math.round(num(l.upcoming, d.upcoming, LIMITS.upcoming)),
      mode: oneOf(l.mode, MODES, d.mode),
      rotation: Math.round(num(l.rotation, d.rotation, LIMITS.rotation)),
    },
    photo: {
      brightness: num(p.brightness, DEFAULT_PHOTO.brightness, LIMITS.brightness),
      blur: num(p.blur, DEFAULT_PHOTO.blur, LIMITS.blur),
    },
  };
}

export function sanitizeFrame(input: unknown): FramePrefs {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const bool = (v: unknown, f: boolean) => (typeof v === 'boolean' ? v : f);
  const hide = (AUTO_HIDE_OPTIONS as readonly number[]).includes(o.autoHideMs as number)
    ? (o.autoHideMs as number)
    : DEFAULT_FRAME.autoHideMs;
  return {
    clock: bool(o.clock, DEFAULT_FRAME.clock),
    trackInfo: bool(o.trackInfo, DEFAULT_FRAME.trackInfo),
    burnIn: bool(o.burnIn, DEFAULT_FRAME.burnIn),
    autoHideMs: hide,
  };
}

/** Lyric size that fits the frame, before the user's scale. */
export function baseLyricSize(frameW: number, frameH: number): number {
  const landscape = frameW > frameH;
  return Math.min(frameW, frameH) / (landscape ? 15 : 13.5);
}

/** Photo blur radius for expo-image. */
export const blurRadiusFor = (blur: number): number => Math.round(blur * 24);
