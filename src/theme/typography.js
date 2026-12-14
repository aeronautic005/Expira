import { Platform } from 'react-native';

/**
 * Expira 3-Tier Editorial Typography Scale
 * - Tier 1 (Serif Display): Calm Sentence Case focal headings & hero numbers
 * - Tier 2 (Clean Sans): Scannable Title Case product/zone names & body copy
 * - Tier 3 (Tracked Micro): Quiet uppercase eyebrows, pills & nav labels
 */

export const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, Times New Roman, serif',
});

export const typeScale = {
  // Tier 1: Editorial Serif Focal Points
  screenTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '400',
    letterSpacing: -0.2,
  },
  heroTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '400',
  },
  cardSerif: {
    fontFamily: SERIF_FONT,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '400',
  },

  // Tier 2: Scannable Content
  itemTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  zoneTitle: {
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: '600',
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '400',
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },

  // Tier 3: Quiet Tracked Structural Labels
  eyebrow: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  pillLabel: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
};
