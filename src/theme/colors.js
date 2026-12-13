/**
 * Expira Color System — Cozy Warm-Cream & Dusty/Powder Blue Palette
 * Inspired by friendly tactile minimalism with harmonized semantic status badges.
 */

export const lightColors = {
  mode: 'light',
  // Core Surfaces
  background: '#FCFBF2',       // Warm vanilla cream
  surface: '#F6F3E6',          // Soft ivory card
  surfaceElevated: '#FFFFFF',  // Crisp paper white for modals/inputs
  surfaceAccent: '#E3EFF9',    // Soft powder-blue highlight surface
  surfaceAccentStrong: '#B4D3EC', // Richer sky-blue panel (like Loop active card)

  // Brand Accents
  primary: '#56748C',          // Dusty steel blue
  primaryPressed: '#455F75',
  primarySoft: '#DCEAF6',
  secondary: '#A3C8E8',        // Powder sky blue

  // Typography
  text: '#1C1E21',             // Warm charcoal ink
  textSecondary: '#5A626A',    // Muted slate ink
  textMuted: '#8B9095',
  textOnPrimary: '#FCFBF2',

  // Borders & Dividers
  border: '#E3DEC9',           // Warm sand border
  borderStrong: '#CFC8AE',
  waveStroke: '#D2CBB3',

  // Bottom Navigation Pill Dock
  dockBg: '#15171A',           // Crisp ink pill
  dockIcon: '#9AA3AC',
  dockIconActive: '#FCFBF2',
  fabBg: '#56748C',
  fabIcon: '#FCFBF2',
  fabBorder: '#FCFBF2',

  // Harmonized Expiration Status Badges
  statusExpired: '#C94D4D',
  statusExpiredBg: '#FCE8E8',
  statusExpiredBorder: '#F2C1C1',

  statusSoon: '#C68624',
  statusSoonBg: '#FDF2DC',
  statusSoonBorder: '#F1D69F',

  statusValid: '#4A8C67',
  statusValidBg: '#E4F3EA',
  statusValidBorder: '#B7DFC8',

  // Misc
  shadow: '#1C1E21',
  overlay: 'rgba(21, 23, 26, 0.45)',
};

export const darkColors = {
  mode: 'dark',
  // Core Surfaces
  background: '#16191D',       // Deep warm slate
  surface: '#20252C',          // Elevated dark card
  surfaceElevated: '#282E37',  // Modal / input surface
  surfaceAccent: '#223242',    // Deep steel-blue highlight
  surfaceAccentStrong: '#2D465E',

  // Brand Accents
  primary: '#7FAFD4',          // Soft sky blue
  primaryPressed: '#6A9BC2',
  primarySoft: '#25394B',
  secondary: '#56748C',        // Dusty steel blue

  // Typography
  text: '#F7F5E8',             // Warm cream ink
  textSecondary: '#A8B1BA',    // Soft silver-slate
  textMuted: '#737D87',
  textOnPrimary: '#12161A',

  // Borders & Dividers
  border: '#303740',
  borderStrong: '#414A56',
  waveStroke: '#363E49',

  // Bottom Navigation Pill Dock
  dockBg: '#0D0F12',
  dockIcon: '#6E7781',
  dockIconActive: '#F7F5E8',
  fabBg: '#7FAFD4',
  fabIcon: '#12161A',
  fabBorder: '#16191D',

  // Harmonized Expiration Status Badges (Dark-adapted, low glare)
  statusExpired: '#F08080',
  statusExpiredBg: '#3A2124',
  statusExpiredBorder: '#633338',

  statusSoon: '#E9B45C',
  statusSoonBg: '#392E1C',
  statusSoonBorder: '#634E2B',

  statusValid: '#7CC49A',
  statusValidBg: '#1D3327',
  statusValidBorder: '#2F5741',

  // Misc
  shadow: '#000000',
  overlay: 'rgba(0, 0, 0, 0.65)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
};
