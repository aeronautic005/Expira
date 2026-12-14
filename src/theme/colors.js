/**
 * Expira Color System — Organic Warm Sand & Forest Olive Palette
 * Inspired by calm, editorial minimalism (MOYA aesthetic) with Light & Dark modes.
 */

export const lightColors = {
  mode: 'light',
  // Core Surfaces
  background: '#F2ECE1',          // Warm sand / linen canvas
  surface: '#E8E0D2',             // Soft warm stone card
  surfaceElevated: '#F9F5EE',     // Crisp cream for inputs & sheets
  surfaceAccent: '#E1D9C9',       // Deeper warm travertine highlight
  surfaceAccentStrong: '#D5CBB8', // Richer linen panel

  // Brand Accents (Deep Forest Matcha Olive)
  primary: '#3B4431',             // Deep forest olive
  primaryPressed: '#2E3626',
  primarySoft: '#DDE3D5',         // Pale sage tint
  secondary: '#6B785A',           // Muted sage olive

  // Typography
  text: '#23261E',                // Deep espresso olive ink
  textSecondary: '#656359',       // Warm stone gray
  textMuted: '#928E82',           // Soft muted linen ink
  textOnPrimary: '#F4EFE6',       // Warm cream text on forest olive

  // Borders & Dividers
  border: '#D9D0C1',              // Hairline warm sand border
  borderStrong: '#C5B9A5',
  waveStroke: '#D0C6B4',

  // Full-Width Forest Olive Bottom Navigation Bar
  dockBg: '#3B4431',              // Deep forest olive bar
  dockIcon: '#B9C0B0',            // Soft sage-cream inactive
  dockIconActive: '#F5F0E6',      // Warm cream active
  fabBg: '#4E5B40',               // Elevated moss button
  fabIcon: '#F5F0E6',
  fabBorder: '#F2ECE1',

  // Harmonized Organic Status Badges
  statusExpired: '#B04A3A',       // Muted terracotta rust
  statusExpiredBg: '#F4E1DD',
  statusExpiredBorder: '#E3BEB6',

  statusSoon: '#A87420',          // Warm ochre honey
  statusSoonBg: '#F4EBD6',
  statusSoonBorder: '#E3CF9E',

  statusValid: '#46613E',         // Forest sage
  statusValidBg: '#E1EADC',
  statusValidBorder: '#BFD3B5',

  // Misc
  shadow: '#23261E',
  overlay: 'rgba(28, 32, 23, 0.48)',
  desktopBackdrop: '#DDD2C2',     // Warm sand studio backdrop for PhoneFrame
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
