/**
 * AFTERGLOW design tokens.
 * Feel: cinematic, warm, quiet. Not: a gadget dashboard.
 * Seed: ember dusk (#F2B880): the light after sunset, matching the brand mark.
 *
 * Contrast (WCAG 2.x), checked on `bg`:
 *   text          #F4F1EC  17.6:1
 *   textSecondary ~#9C9995  6.6:1
 *   onAction on action      10.2:1
 *   textFaint is decorative / disabled only.
 */
export const color = {
  bg: '#0B0A0F',
  surface: '#15131B',
  surfaceRaised: '#1E1B26',
  borderSubtle: 'rgba(255,255,255,0.08)',
  borderControl: 'rgba(244,241,236,0.38)',
  text: '#F4F1EC',
  textSecondary: 'rgba(244,241,236,0.62)',
  textFaint: 'rgba(244,241,236,0.38)',
  action: '#F2B880',
  actionPressed: '#E6A86C',
  onAction: '#241307',
  signature: '#E8735A',
  danger: '#FF8A7A',
  scrim: 'rgba(5,4,8,0.55)',
} as const;

/** Lyrics and display moments use Fraunces; controls use Manrope. */
export const font = {
  display: 'Fraunces_300Light',
  displayItalic: 'Fraunces_300Light_Italic',
  lyric: 'Fraunces_400Regular',
  lyricStrong: 'Fraunces_600SemiBold',
  ui: 'Manrope_500Medium',
  uiStrong: 'Manrope_700Bold',
} as const;

/** Font file for a lyric family + weight (all are loaded in the root layout). */
export function lyricFontFamily(
  family: 'serif' | 'serifItalic' | 'sans',
  weight: 'regular' | 'bold',
): string {
  if (family === 'sans') return weight === 'bold' ? 'Manrope_700Bold' : 'Manrope_500Medium';
  if (family === 'serifItalic')
    return weight === 'bold' ? 'Fraunces_600SemiBold_Italic' : 'Fraunces_400Regular_Italic';
  return weight === 'bold' ? 'Fraunces_600SemiBold' : 'Fraunces_400Regular';
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 10, md: 16, lg: 28, pill: 999 } as const;

export const motion = {
  pressMs: 100,
  controlsFadeMs: 220,
  imageCrossfadeMs: 350,
  lyricCycleMs: 3800,
  lyricFadeMs: 700,
  controlsAutoHideMs: 4000,
  /** Auto-hide delay after the user has interacted with the controls. */
  controlsLingerMs: 8000,
} as const;

export const type = {
  display: { fontFamily: font.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.4 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30 },
  lyric: { fontFamily: font.lyric, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: font.ui, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: font.uiStrong, fontSize: 16, lineHeight: 20 },
  caption: { fontFamily: font.ui, fontSize: 13, lineHeight: 18 },
} as const;

/** Minimum touch target (48dp Android / 44pt iOS). */
export const touchTarget = 48;
