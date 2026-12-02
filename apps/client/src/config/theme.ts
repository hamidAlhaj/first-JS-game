/** Client-only presentation constants (colors, fonts). Gameplay numbers live in @alaa/shared. */
export const Theme = {
  background: '#0b0b12',
  text: '#f2efe6',
  textDim: '#9a96a6',
  accent: '#ffd54a',
  accentDark: '#ff9f1c',
  danger: '#e63946',
  buttonFill: 0x2a2738,
  buttonFillHover: 0x3a3650,
  buttonStroke: 0xffd54a,
  fontFamily: '"Trebuchet MS", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
} as const;

/** Story / Arabic text: the bundled Cairo font (offline, @fontsource/cairo), then system fallbacks. */
export const STORY_FONT = 'Cairo, "Noto Naskh Arabic", "Segoe UI", Tahoma, sans-serif';
