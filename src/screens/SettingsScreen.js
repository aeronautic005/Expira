import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import {
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  useSettings,
} from '../context/SettingsContext';
import { WaveDivider } from '../components/WaveDivider';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
];

const ALERT_LEAD_OPTIONS = [3, 7, 14];

export function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { user, isCloudAvailable, signOut } = useAuth();
  const { syncState, triggerSync } = useInventory();
  const { settings, updateSettings } = useSettings();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Appearance, preferences & cloud sync
        </Text>
      </View>

      <WaveDivider />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Account & Cloud Sync Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={[styles.avatar, { backgroundColor: colors.surfaceAccent }]}>
              <Ionicons name="person-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {user?.name || 'My Pantry'}
              </Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {user?.isGuest
                  ? 'Local Offline Mode'
                  : user?.email || 'Cloud Account'}
              </Text>
            </View>
          </View>

          <Text style={[styles.syncNote, { color: colors.textSecondary }]}>
            {isCloudAvailable
              ? `Cloud Sync status: ${syncState.status}`
              : 'Supabase not connected yet — copy .env.example to .env and add your Supabase URL & Anon Key to enable cross-device sync.'}
          </Text>

          <View style={styles.accountActions}>
            {!user?.isGuest && isCloudAvailable && (
              <Pressable
                onPress={triggerSync}
                style={[styles.smallBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.smallBtnText, { color: colors.textOnPrimary }]}>
                  Sync Now
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={signOut}
              style={[
                styles.smallBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.smallBtnText, { color: colors.text }]}>
                {user?.isGuest ? 'Switch to Account' : 'Sign Out'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Theme Selector (Light / Dark / Auto) */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Appearance</Text>
        <View style={styles.segmentedRow}>
          {THEME_OPTIONS.map((opt) => {
            const active = preference === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setPreference(opt.key)}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={opt.icon}
                  size={16}
                  color={active ? colors.textOnPrimary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Currency Selector */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Currency</Text>
        <View style={styles.chipWrap}>
          {CURRENCY_OPTIONS.map((c) => {
            const active = settings.currencyCode === c.code;
            return (
              <Pressable
                key={c.code}
                onPress={() =>
                  updateSettings({ currencyCode: c.code, currencySymbol: c.symbol })
                }
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {c.symbol} {c.code}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Date Format Selector */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Date Format</Text>
        <View style={styles.chipWrap}>
          {DATE_FORMAT_OPTIONS.map((fmt) => {
            const active = settings.dateFormat === fmt.id;
            return (
              <Pressable
                key={fmt.id}
                onPress={() => updateSettings({ dateFormat: fmt.id })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {fmt.example}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Default Reminder Lead Time */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          "Expiring Soon" Threshold
        </Text>
        <View style={styles.segmentedRow}>
          {ALERT_LEAD_OPTIONS.map((days) => {
            const active = settings.defaultAlertDays === days;
            return (
              <Pressable
                key={days}
                onPress={() => updateSettings({ defaultAlertDays: days })}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {days} days
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 110,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
  },
  syncNote: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  accountActions: {
    flexDirection: 'row',
    gap: 10,
  },
  smallBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  smallBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
