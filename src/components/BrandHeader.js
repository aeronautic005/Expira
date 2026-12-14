import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useInventory } from '../context/InventoryContext';

/**
 * Editorial centered brand header matching the MOYA reference:
 * Left: Back arrow OR Theme toggle
 * Center: EXPIRA serif wordmark + PANTRY & FRESHNESS tracked micro-subtitle
 * Right: Alert / Watchlist icon with live expiring count badge
 */
export function BrandHeader({ onBack, onOpenWatchlist }) {
  const { colors, isDark, setPreference } = useTheme();
  const { summary } = useInventory();
  const alertCount = summary.expired + summary.expiringSoon;

  return (
    <View style={[styles.bar, { borderBottomColor: colors.border }]}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.sideBtn, pressed && { opacity: 0.65 }]}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => setPreference(isDark ? 'light' : 'dark')}
          style={({ pressed }) => [styles.sideBtn, pressed && { opacity: 0.65 }]}
          accessibilityLabel="Toggle light or dark mode"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={20}
            color={colors.text}
          />
        </Pressable>
      )}

      <View style={styles.center}>
        <Text
          style={[
            styles.wordmark,
            {
              color: colors.text,
              fontFamily: Platform.select({
                ios: 'Georgia',
                android: 'serif',
                default: 'Georgia, Times New Roman, serif',
              }),
            },
          ]}
        >
          EXPIRA
        </Text>
        <Text style={[styles.submark, { color: colors.textSecondary }]}>
          PANTRY &amp; FRESHNESS
        </Text>
      </View>

      <Pressable
        onPress={onOpenWatchlist}
        disabled={!onOpenWatchlist}
        style={({ pressed }) => [
          styles.sideBtn,
          pressed && onOpenWatchlist && { opacity: 0.65 },
        ]}
        accessibilityLabel="Expiring watchlist"
      >
        <Ionicons name="notifications-outline" size={20} color={colors.text} />
        {alertCount > 0 && (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.badgeText, { color: colors.textOnPrimary }]}>
              {alertCount > 9 ? '9+' : alertCount}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  sideBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  center: {
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '400',
    letterSpacing: 4,
  },
  submark: {
    fontSize: 8.5,
    fontWeight: '600',
    letterSpacing: 2.2,
    marginTop: 2,
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
});
