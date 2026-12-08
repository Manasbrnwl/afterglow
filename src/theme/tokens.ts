/**
 * Design tokens for configuration screens (dark, cinematic).
 * The dashboard itself is chrome-free; only lyrics and controls use these.
 * Final palette and typography are set during the Phase 1 design pass.
 */
export const color = {
  bg: '#0B0A0F',
  surface: '#15131B',
  surfaceRaised: '#1E1B26',
  border: 'rgba(255,255,255,0.08)',
  text: '#F4F1EC',
  textMuted: 'rgba(244,241,236,0.62)',
  textFaint: 'rgba(244,241,236,0.38)',
  accent: '#F2B880',
  danger: '#FF6B6B',
  scrim: 'rgba(0,0,0,0.45)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;

export const motion = {
  /** Controls overlay fade in/out. */
  controlsFadeMs: 220,
  /** Background image crossfade when the photo changes. */
  imageCrossfadeMs: 450,
  /** Default auto-hide delay for dashboard controls. */
  controlsAutoHideMs: 4000,
} as const;

export const type = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 22 },
  caption: { fontSize: 13, lineHeight: 18 },
} as const;
