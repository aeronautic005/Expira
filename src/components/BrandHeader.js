import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useInventory } from '../context/InventoryContext';
import { ExpiraEmblem } from './SplashScreen';

/**
 * Editorial Brand Header:
 * Left: (Optional back arrow) + Enlarged Pantry Jar Emblem & EXPIRA Horizontal Lockup
 * Right: Theme Toggle (Light/Dark) + Watchlist Notification Bell with live count badge
 */
export function BrandHeader({ onBack, onOpenWatchlist }) {
  const { colors, isDark, setPreference } = useTheme();
  const { summary } = useInventory();
  const alertCount = summary.expired + summary.expiringSoon;

  return (
    <View style={[styles.bar, { borderBottomColor: colors.border }]}>
      {/* Left: Back (on detail screens) + Enlarged Logo & Brand Lockup */}
      <View style={styles.leftGroup}>
        {onBack && (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.65 }]}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={21} color={colors.text} />
          </Pressable>
        )}

        <View style={styles.lockup}>
          <ExpiraEmblem color={colors.primary} size={38} />
          <View style={styles.wordmarkCol}>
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
        </View>
      </View>

      {/* Right: Theme Toggle + Expiring Alerts Bell */}
      <View style={styles.rightGroup}>
        <Pressable
          onPress={() => setPreference(isDark ? 'light' : 'dark')}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.65 }]}
          accessibilityLabel="Toggle light or dark mode"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={19}
            color={colors.text}
          />
        </Pressable>

        <Pressable
          onPress={onOpenWatchlist}
          disabled={!onOpenWatchlist}
          style={({ pressed }) => [
            styles.iconBtn,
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
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  wordmarkCol: {
    alignItems: 'flex-start',
  },
  wordmark: {
    fontSize: 20,
    fontWeight: '400',
    letterSpacing: 3.5,
  },
  submark: {
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
