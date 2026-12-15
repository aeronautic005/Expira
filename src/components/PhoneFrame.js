import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/**
 * When viewed in a desktop browser or VS Code Simple Browser, automatically frames
 * the app in a clean 390x844 phone-sized viewport. On real phones, renders full-screen.
 */
export function PhoneFrame({ children, screenBg = null }) {
  const { width, height } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const resolvedBg = screenBg || colors.background;

  const shouldFrame = Platform.OS === 'web' && width > 520;

  if (!shouldFrame) {
    return (
      <View style={[styles.fullScreen, { backgroundColor: resolvedBg }]}>
        {children}
      </View>
    );
  }

  const frameHeight = Math.min(844, Math.max(660, height - 48));

  return (
    <View
      style={[
        styles.desktopBackdrop,
        { backgroundColor: colors.desktopBackdrop || (isDark ? '#0E100C' : '#DDD2C2') },
      ]}
    >
      <View
        style={[
          styles.phoneBezel,
          {
            height: frameHeight,
            backgroundColor: resolvedBg,
            borderColor: '#111317',
          },
        ]}
      >
        <View style={styles.notchRow}>
          <View style={styles.notch} />
        </View>
        <View style={styles.phoneScreen}>{children}</View>
      </View>
      <Text
        style={[
          styles.previewCaption,
          { color: isDark ? 'rgba(242, 236, 225, 0.55)' : 'rgba(59, 68, 49, 0.65)' },
        ]}
      >
        EXPIRA · Mobile Preview (390×{Math.round(frameHeight)})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
  },
  desktopBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  phoneBezel: {
    width: 390,
    borderRadius: 42,
    borderWidth: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.38,
    shadowRadius: 30,
  },
  notchRow: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
    pointerEvents: 'none',
  },
  notch: {
    width: 96,
    height: 20,
    borderRadius: 12,
    backgroundColor: '#111317',
  },
  phoneScreen: {
    flex: 1,
    paddingTop: 22,
  },
  previewCaption: {
    marginTop: 10,
    fontSize: 12,
    color: 'rgba(252, 251, 242, 0.65)',
    letterSpacing: 0.4,
  },
});
