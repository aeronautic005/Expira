import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT } from '../theme/typography';

/**
 * Minimalist Expira Emblem SVG (botanical freshness crest in warm cream).
 */
export function ExpiraEmblem({ color = '#EFE9DF', size = 44 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Circle
        cx="24"
        cy="24"
        r="20"
        stroke={color}
        strokeWidth="1.2"
        strokeOpacity="0.45"
      />
      {/* Stylized fresh leaf / hourglass freshness crest */}
      <Path
        d="M 24 12 C 17 17, 15 24, 24 35 C 33 24, 31 17, 24 12 Z"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M 24 16 L 24 34"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <Path
        d="M 24 23 L 28.5 19.5"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <Path
        d="M 24 27 L 19.5 23.5"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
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
        duration: 1750,
        useNativeDriver: false,
      }),
      Animated.timing(fade, {
        toValue: 0,
        duration: 280,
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
      <View style={styles.topSpacer} />

      {/* Centered Logo + Editorial Wordmark */}
      <View style={styles.centerBlock}>
        <ExpiraEmblem color={ink} size={56} />
        <Text style={[styles.wordmark, { color: ink, fontFamily: SERIF_FONT }]}>
          EXPIRA
        </Text>
        <Text style={[styles.submark, { color: subInk }]}>
          PANTRY &amp; FRESHNESS
        </Text>
      </View>

      {/* Bottom Motto + Animated LOADING... Bar */}
      <View style={styles.bottomBlock}>
        <Text style={[styles.motto, { color: subInk }]}>
          MINDFUL PANTRY.{'\n'}ZERO WASTE MOMENTS.
        </Text>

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
    paddingHorizontal: 28,
    paddingVertical: 36,
    justifyContent: 'space-between',
  },
  topSpacer: {
    height: 24,
  },
  centerBlock: {
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 38,
    fontWeight: '400',
    letterSpacing: 9,
    marginTop: 18,
  },
  submark: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 3.4,
    marginTop: 8,
  },
  bottomBlock: {
    width: '100%',
  },
  motto: {
    fontSize: 10.5,
    letterSpacing: 2,
    lineHeight: 17,
    marginBottom: 22,
  },
  loadingLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 2.2,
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
