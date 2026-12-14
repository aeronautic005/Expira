import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { typeScale } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import {
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  DIGEST_HOUR_OPTIONS,
  useSettings,
} from '../context/SettingsContext';
import {
  buildNotificationPlan,
  formatHourLabel,
  sendTestNotification,
} from '../services/notifications';
import { BrandHeader } from '../components/BrandHeader';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
];

const ALERT_LEAD_OPTIONS = [3, 7, 14];

export function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { user, isCloudAvailable, signOut } = useAuth();
  const { items, syncState, triggerSync } = useInventory();
  const { settings, updateSettings } = useSettings();

  const [testBanner, setTestBanner] = useState(null);

  const notificationPlan = useMemo(
    () => buildNotificationPlan(items, settings),
    [items, settings]
  );

  const handleTestNotification = async () => {
    const res = await sendTestNotification(items, settings);
    if (res.delivered === 'denied') {
      setTestBanner({
        title: 'Permission Needed',
        body: 'Enable notifications for Expira in your device settings.',
      });
    } else {
      setTestBanner({
        title: res.title,
        body: res.body,
      });
    }
    setTimeout(() => setTestBanner(null), 5000);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader />

      <View style={styles.header}>
        <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
          Preferences
        </Text>
        <Text style={[typeScale.screenTitle, { color: colors.text }]}>
          Profile &amp; Settings
        </Text>
        <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 3 }]}>
          Appearance, smart reminders, and cloud sync.
        </Text>
      </View>

      {/* Cozy In-App Test Notification Banner */}
      {testBanner && (
        <View
          style={[
            styles.toastBanner,
            { backgroundColor: colors.dockBg, borderColor: colors.primary },
          ]}
        >
          <Ionicons name="notifications" size={18} color={colors.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.toastTitle, { color: colors.dockIconActive }]}>
              {testBanner.title}
            </Text>
            <Text style={[styles.toastBody, { color: colors.dockIcon }]}>
              {testBanner.body}
            </Text>
          </View>
        </View>
      )}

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
                {user?.isGuest ? 'Local Offline Mode' : user?.email || 'Cloud Account'}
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
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.smallBtnText, { color: colors.text }]}>
                {user?.isGuest ? 'Switch to Account' : 'Sign Out'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Smart Expiration Reminders Section */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Smart Expiration Reminders
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: colors.text }]}>
                Expiration Alerts
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                Remind you before items expire
              </Text>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={(val) => updateSettings({ notificationsEnabled: val })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surfaceElevated}
            />
          </View>

          {settings.notificationsEnabled && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
                Reminder Style
              </Text>
              <View style={styles.segmentedRowCompact}>
                <Pressable
                  onPress={() => updateSettings({ dailyDigestEnabled: true })}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: settings.dailyDigestEnabled
                        ? colors.primary
                        : colors.surfaceElevated,
                      borderColor: settings.dailyDigestEnabled
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: settings.dailyDigestEnabled
                          ? colors.textOnPrimary
                          : colors.text,
                      },
                    ]}
                  >
                    Daily Digest
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => updateSettings({ dailyDigestEnabled: false })}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: !settings.dailyDigestEnabled
                        ? colors.primary
                        : colors.surfaceElevated,
                      borderColor: !settings.dailyDigestEnabled
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: !settings.dailyDigestEnabled
                          ? colors.textOnPrimary
                          : colors.text,
                      },
                    ]}
                  >
                    Per-Item Alerts
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
                Reminder Time ({formatHourLabel(settings.dailyDigestHour)})
              </Text>
              <View style={styles.chipWrapCompact}>
                {DIGEST_HOUR_OPTIONS.map((opt) => {
                  const active = settings.dailyDigestHour === opt.hour;
                  return (
                    <Pressable
                      key={opt.hour}
                      onPress={() => updateSettings({ dailyDigestHour: opt.hour })}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.primary
                            : colors.surfaceElevated,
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
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Live Scheduled Digest Preview */}
              <View
                style={[
                  styles.previewBox,
                  { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
                ]}
              >
                <View style={styles.previewHeader}>
                  <Ionicons name="notifications-outline" size={15} color={colors.primary} />
                  <Text style={[styles.previewHeading, { color: colors.primary }]}>
                    {settings.dailyDigestEnabled
                      ? `Daily Digest Preview · ${formatHourLabel(settings.dailyDigestHour)}`
                      : `Scheduled Per-Item Alerts (${notificationPlan.perItemTriggers.length})`}
                  </Text>
                </View>
                <Text style={[styles.previewBody, { color: colors.text }]}>
                  {settings.dailyDigestEnabled
                    ? notificationPlan.digest.body
                    : notificationPlan.perItemTriggers[0]?.body ||
                      'No upcoming future item triggers yet.'}
                </Text>

                <Pressable
                  onPress={handleTestNotification}
                  style={[styles.testBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="paper-plane-outline" size={14} color={colors.textOnPrimary} />
                  <Text style={[styles.testBtnText, { color: colors.textOnPrimary }]}>
                    Send Test Alert
                  </Text>
                </Pressable>
              </View>
            </>
          )}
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
    paddingBottom: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 1.8,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  toastBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toastBody: {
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
    marginBottom: 18,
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 14,
    opacity: 0.7,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  segmentedRowCompact: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  chipWrapCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  previewBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  previewHeading: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewBody: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  testBtnText: {
    fontSize: 12,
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
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
