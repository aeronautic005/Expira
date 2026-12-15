import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT } from '../theme/typography';

/**
 * Expira Primary Mark SVG — Pantry Jar + Botanical Freshness Sprig.
 * Crisp monochrome vector that adapts automatically to Light & Dark mode.
 */
export function ExpiraEmblem({ color = '#EFE9DF', size = 56 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Lid Handle Knob */}
      <Path
        d="M 27 12 C 27 9.5, 28.8 8.5, 32 8.5 C 35.2 8.5, 37 9.5, 37 12"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Solid Rounded Jar Lid */}
      <Path
        d="M 19 16 C 19 13.8, 20.8 12.2, 23 12.2 L 41 12.2 C 42.6 12.2, 43.8 13, 44.3 14.3 L 41.5 17.5 L 19 17.5 Z"
        fill={color}
      />

      {/* Jar Neck Rim */}
      <Path
        d="M 19.5 21 L 41.5 21"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Jar Body Outline (with clean editorial break on top-right where the sprig emerges) */}
      <Path
        d="M 21.5 21 C 21.5 24, 17 26, 17 31 L 17 47 C 17 52.5, 20.5 55.5, 26 55.5 L 38 55.5 C 43.5 55.5, 47 52.5, 47 47 L 47 38.5"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Curved Botanical Stem sweeping from bottom-left out through top-right */}
      <Path
        d="M 19.5 53 C 24 44, 33 36, 44 25 C 47 21.5, 48.5 17.5, 50 13.5"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Top-right tip leaf rising above the lid */}
      <Path
        d="M 45.5 23.5 C 43.5 17, 46.5 11.5, 52.5 9.5 C 53.5 16, 50.5 21, 45.5 23.5 Z"
        fill={color}
      />

      {/* Upper-left interior leaf */}
      <Path
        d="M 35 33.5 C 31.5 28.5, 32 23.5, 36.5 21.5 C 39.5 25.5, 38.5 30.5, 35 33.5 Z"
        fill={color}
      />

      {/* Mid-left interior leaf */}
      <Path
        d="M 26.5 41.5 C 23 36.5, 23.5 31.5, 28 29.5 C 31 33.5, 30 38.5, 26.5 41.5 Z"
        fill={color}
      />

      {/* Mid-right leaf breaking outside the jar rim */}
      <Path
        d="M 39.5 31 C 45 27.5, 51 28.5, 54.5 32.5 C 49.5 36, 43.5 35.5, 39.5 31 Z"
        fill={color}
      />

      {/* Lower-right interior leaf */}
      <Path
        d="M 30 43.5 C 35 40.5, 40.5 41.5, 43.5 45.5 C 39 48.5, 33.5 47.5, 30 43.5 Z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * Animated MOYA-inspired Deep Forest Olive Splash Screen:
 * Shows the Expira emblem, serif wordmark, and smooth LOADING... progress bar,
 * then fades cleanly into the Auth screen or Home Dashboard.
 */
export function SplashScreen({ onFinish }) {
  const { isDark } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: 1600,
        useNativeDriver: false,
      }),
      Animated.timing(fade, {
        toValue: 0,
        duration: 260,
        useNativeDriver: false,
      }),
    ]);

    anim.start(({ finished }) => {
      if (finished && onFinish) {
        onFinish();
      }
    });

    return () => anim.stop();
  }, [progress, fade, onFinish]);

  const bg = isDark ? '#161913' : '#3B4431';
  const ink = '#EFE9DF';
  const subInk = 'rgba(239, 233, 223, 0.72)';

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor: bg, opacity: fade }]}>
      {/* Centered Logo + Editorial Wordmark (optically balanced) */}
      <View style={styles.centerBlock}>
        <ExpiraEmblem color={ink} size={86} />
        <Text style={[styles.wordmark, { color: ink, fontFamily: SERIF_FONT }]}>
          EXPIRA
        </Text>
        <Text style={[styles.submark, { color: subInk }]}>
          PANTRY &amp; FRESHNESS
        </Text>
        <View style={styles.centerRule} />
        <Text style={[styles.motto, { color: subInk }]}>
          Mindful pantry · Zero waste moments
        </Text>
      </View>

      {/* Bottom Aligned LOADING... Bar */}
      <View style={styles.bottomBlock}>
        <Text style={[styles.loadingLabel, { color: subInk }]}>LOADING...</Text>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: barWidth, backgroundColor: ink }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 42,
    justifyContent: 'space-between',
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 24,
  },
  wordmark: {
    fontSize: 40,
    fontWeight: '400',
    letterSpacing: 9,
    paddingLeft: 9,
    textAlign: 'center',
    marginTop: 18,
  },
  submark: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 3.4,
    paddingLeft: 3.4,
    textAlign: 'center',
    marginTop: 8,
  },
  centerRule: {
    width: 36,
    height: 1,
    backgroundColor: 'rgba(239, 233, 223, 0.30)',
    marginVertical: 18,
  },
  motto: {
    fontSize: 12,
    letterSpacing: 0.8,
    paddingLeft: 0.8,
    textAlign: 'center',
  },
  bottomBlock: {
    width: '100%',
    alignItems: 'center',
  },
  loadingLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 2.2,
    paddingLeft: 2.2,
    textAlign: 'center',
    marginBottom: 10,
  },
  track: {
    width: '100%',
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(239, 233, 223, 0.22)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
