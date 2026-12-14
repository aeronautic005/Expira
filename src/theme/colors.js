/**
 * Expira Color System — Organic Warm Sand & Forest Olive Palette
 * Inspired by calm, editorial minimalism (MOYA aesthetic) with Light & Dark modes.
 */

export const lightColors = {
  mode: 'light',
  // Core Surfaces (Richer, deeper warm oat-sand & linen matching MOYA reference)
  background: '#E5DAC9',          // Rich warm oat-sand canvas
  surface: '#D9CCBA',             // Deeper warm taupe-stone card
  surfaceElevated: '#EDE4D5',     // Soft warm parchment for inputs & sheets (never stark white)
  surfaceAccent: '#D2C3AE',       // Warm travertine highlight
  surfaceAccentStrong: '#C5B49D', // Deeper sand panel

  // Brand Accents (Deep Forest Matcha Olive)
  primary: '#3B4431',             // Deep forest olive
  primaryPressed: '#2E3626',
  primarySoft: '#CFD4C4',         // Muted sage-sand tint
  secondary: '#6B785A',           // Muted sage olive

  // Typography
  text: '#23261E',                // Deep espresso olive ink
  textSecondary: '#5B594F',       // Warm stone gray
  textMuted: '#837F73',           // Muted linen ink
  textOnPrimary: '#ECE3D5',       // Warm sand-cream text on forest olive

  // Borders & Dividers
  border: '#CBBCA8',              // Subtle warm sand hairline
  borderStrong: '#B7A791',
  waveStroke: '#C1B29D',

  // Full-Width Forest Olive Bottom Navigation Bar
  dockBg: '#3B4431',              // Deep forest olive bar
  dockIcon: '#B9C0B0',            // Soft sage-cream inactive
  dockIconActive: '#ECE3D5',      // Warm sand-cream active
  fabBg: '#4E5B40',               // Elevated moss button
  fabIcon: '#ECE3D5',
  fabBorder: '#E5DAC9',

  // Harmonized Organic Status Badges
  statusExpired: '#A94435',       // Muted terracotta rust
  statusExpiredBg: '#EAD2CB',
  statusExpiredBorder: '#D5AEA4',

  statusSoon: '#9C6B1C',          // Warm ochre honey
  statusSoonBg: '#EAE0C6',
  statusSoonBorder: '#D5C192',

  statusValid: '#3F5A38',         // Forest sage
  statusValidBg: '#D3DEC9',
  statusValidBorder: '#B1C4A5',

  // Misc
  shadow: '#23261E',
  overlay: 'rgba(26, 30, 21, 0.52)',
  desktopBackdrop: '#D3C3AE',     // Rich warm sand studio backdrop for PhoneFrame
};

export const darkColors = {
  mode: 'dark',
  // Core Surfaces (Deep Forest Evening)
  background: '#161913',          // Deep forest espresso
  surface: '#20251C',             // Elevated olive charcoal card
  surfaceElevated: '#282E23',     // Modal / input surface
  surfaceAccent: '#2B3325',       // Richer moss-tinted panel
  surfaceAccentStrong: '#343E2D',

  // Brand Accents
  primary: '#9AA986',             // Soft botanical sage
  primaryPressed: '#869673',
  primarySoft: '#2A3324',
  secondary: '#6E7D5C',           // Muted olive

  // Typography
  text: '#F2ECE1',                // Warm linen cream
  textSecondary: '#ACA99E',       // Soft warm stone
  textMuted: '#7B796F',
  textOnPrimary: '#161913',       // Deep forest ink on sage buttons

  // Borders & Dividers
  border: '#31382B',
  borderStrong: '#434C3B',
  waveStroke: '#384031',

  // Bottom Navigation Bar
  dockBg: '#0F120D',
  dockIcon: '#7E8675',
  dockIconActive: '#F2ECE1',
  fabBg: '#9AA986',
  fabIcon: '#161913',
  fabBorder: '#161913',

  // Harmonized Status Badges (Dark-adapted)
  statusExpired: '#E28678',
  statusExpiredBg: '#38221F',
  statusExpiredBorder: '#5E3631',

  statusSoon: '#DFB161',
  statusSoonBg: '#362D1C',
  statusSoonBorder: '#5C4B2C',

  statusValid: '#8FB884',
  statusValidBg: '#1F2F1D',
  statusValidBorder: '#344F31',

  // Misc
  shadow: '#000000',
  overlay: 'rgba(0, 0, 0, 0.68)',
  desktopBackdrop: '#0E100C',
};

export const typography = {
  serif: 'Georgia',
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
