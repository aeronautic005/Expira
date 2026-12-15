import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT, typeScale } from '../theme/typography';
import { ExpiraEmblem } from '../components/SplashScreen';
import { HERO_PANTRY_IMAGE } from '../assets/media';

const SLIDES = [
  {
    key: 'zones',
    eyebrow: 'Storage Zones',
    title: 'Every shelf,\ncalmly in order.',
    desc: 'Organize your pantry, fridge, freezer, cellar, and custom zones so you always know what you have on hand.',
    image: require('../../assets/images/zone-pantry.jpg'),
    highlights: ['Custom storage zones', 'Global shelf search'],
  },
  {
    key: 'scan',
    eyebrow: 'Barcode & Smart Alerts',
    title: 'Never forget an\nexpiry date again.',
    desc: 'Scan barcodes with offline caching and receive a gentle daily digest before ingredients spoil.',
    image: require('../../assets/images/item-milk.jpg'),
    highlights: ['Instant barcode auto-fill', 'Calm daily digest alerts'],
  },
  {
    key: 'impact',
    eyebrow: 'Reports & Savings',
    title: 'Track mindfully.\nWaste less.',
    desc: 'Log consumed vs. discarded batches, see your real savings efficiency, and export CSV or PDF reports anytime.',
    image: HERO_PANTRY_IMAGE,
    highlights: ['Live efficiency score', 'One-tap CSV & PDF export'],
  },
];

/**
 * Editorial 3-Slide Introduction Page shown after the Brand Splash Screen.
 * Features a top-right "Skip →" button to jump straight to Login / Sign Up.
 */
export function OnboardingScreen({ onFinish }) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onFinish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar: Brand Mark Left + "Skip →" Right */}
      <View style={styles.topBar}>
        <View style={styles.brandLockup}>
          <ExpiraEmblem color={colors.primary} size={28} />
          <Text style={[styles.brandText, { color: colors.text, fontFamily: SERIF_FONT }]}>
            EXPIRA
          </Text>
        </View>

        <Pressable
          onPress={onFinish}
          style={({ pressed }) => [
            styles.skipBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && { opacity: 0.75 },
          ]}
          accessibilityLabel="Skip introduction"
        >
          <Text style={[styles.skipText, { color: colors.text }]}>Skip</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.text} />
        </Pressable>
      </View>

      {/* Main Editorial Slide Content */}
      <View style={styles.body}>
        <View
          style={[
            styles.photoFrame,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Image source={slide.image} style={styles.photo} resizeMode="cover" />
        </View>

        <View style={styles.copyBlock}>
          <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 8 }]}>
            {slide.eyebrow}
          </Text>
          <Text style={[styles.headline, { color: colors.text, fontFamily: SERIF_FONT }]}>
            {slide.title}
          </Text>
          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 10 }]}>
            {slide.desc}
          </Text>

          {/* Subtle Feature Pills */}
          <View style={styles.highlightsRow}>
            {slide.highlights.map((h) => (
              <View
                key={h}
                style={[
                  styles.highlightPill,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="checkmark" size={13} color={colors.primary} />
                <Text style={[styles.highlightText, { color: colors.textSecondary }]}>
                  {h}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Bottom Progress Dots + Next / Get Started CTA */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, i) => {
            const active = i === index;
            return (
              <Pressable
                key={s.key}
                onPress={() => setIndex(i)}
                style={[
                  styles.dot,
                  {
                    width: active ? 22 : 7,
                    backgroundColor: active ? colors.primary : colors.borderStrong,
                  },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.nextBtn,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.9 },
          ]}
        >
          <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
            {isLast ? 'Get Started' : 'Next'}
          </Text>
          <Ionicons name="arrow-forward" size={15} color={colors.textOnPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandText: {
    fontSize: 18,
    letterSpacing: 3.5,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  skipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  photoFrame: {
    width: '100%',
    height: 235,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  copyBlock: {
    paddingHorizontal: 2,
  },
  headline: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '400',
  },
  highlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  highlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  highlightText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 999,
  },
});
