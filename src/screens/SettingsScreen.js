import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT, typeScale } from '../theme/typography';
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
import { exportReportCSV } from '../services/reportExport';
import { BrandHeader } from '../components/BrandHeader';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
];

const ALERT_LEAD_OPTIONS = [3, 5, 7, 14];

/**
 * Reusable native-style Settings Row with left icon tile, title, right value, and chevron.
 */
function SettingRow({
  icon,
  title,
  value,
  expanded = false,
  onPress,
  rightElement,
  danger = false,
  colors,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && onPress && { opacity: 0.75 },
      ]}
    >
      <View
        style={[
          styles.rowIconWrap,
          {
            backgroundColor: danger ? colors.statusExpiredBg : colors.surfaceAccent,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={16}
          color={danger ? colors.statusExpired : colors.primary}
        />
      </View>

      <Text
        style={[
          styles.rowTitle,
          { color: danger ? colors.statusExpired : colors.text },
        ]}
      >
        {title}
      </Text>

      {rightElement ? (
        rightElement
      ) : (
        <View style={styles.rowRight}>
          {Boolean(value) && (
            <Text style={[styles.rowValue, { color: colors.textSecondary }]}>
              {value}
            </Text>
          )}
          {onPress && (
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-forward'}
              size={15}
              color={colors.textMuted}
            />
          )}
        </View>
      )}
    </Pressable>
  );
}

export function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { user, isCloudAvailable, updateDisplayName, signOut } = useAuth();
  const {
    locations,
    items,
    logs,
    syncState,
    triggerSync,
    clearHistory,
    resetAllData,
  } = useInventory();
  const { settings, updateSettings } = useSettings();

  // Accordion key for inline expandable pickers (only 1 open at a time keeps UI super clean)
  const [openPicker, setOpenPicker] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.name || 'My Pantry');
  const [confirmAction, setConfirmAction] = useState(null); // 'clear_history' | 'reset_all'
  const [toast, setToast] = useState(null);

  const togglePicker = (key) => {
    setOpenPicker((prev) => (prev === key ? null : key));
  };

  const showToast = (title, body) => {
    setToast({ title, body });
    setTimeout(() => setToast(null), 4500);
  };

  const notificationPlan = useMemo(
    () => buildNotificationPlan(items, settings),
    [items, settings]
  );

  const handleSaveName = async () => {
    if (nameDraft.trim()) {
      await updateDisplayName(nameDraft.trim());
    }
    setEditingName(false);
  };

  const handleTestNotification = async () => {
    const res = await sendTestNotification(items, settings);
    if (res.delivered === 'denied') {
      showToast('Permission Needed', 'Enable notifications for Expira in device settings.');
    } else {
      showToast(res.title, res.body);
    }
  };

  const handleExportBackup = async () => {
    try {
      const res = await exportReportCSV({ items, logs, settings });
      showToast('Backup Exported', `Saved ${res.filename}`);
    } catch {
      showToast('Export Failed', 'Unable to export backup right now.');
    }
  };

  const handleConfirmDanger = async () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === 'clear_history') {
      await clearHistory();
      showToast('History Cleared', 'Activity log has been emptied.');
    } else if (action === 'reset_all') {
      await resetAllData();
      showToast('Pantry Reset', 'Restored default zones and starter items.');
    }
  };

  const currentThemeLabel =
    THEME_OPTIONS.find((t) => t.key === preference)?.label || 'Light';
  const currentCurrencyLabel = `${settings.currencySymbol} ${settings.currencyCode}`;
  const currentDateLabel =
    DATE_FORMAT_OPTIONS.find((d) => d.id === settings.dateFormat)?.example ||
    settings.dateFormat;
  const currentDefaultZone =
    locations.find((l) => l.id === settings.defaultLocationId)?.name ||
    locations[0]?.name ||
    'Pantry';
  const initialLetter = (user?.name || 'E').trim().charAt(0).toUpperCase();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader />

      {toast && (
        <View
          style={[
            styles.toastBanner,
            { backgroundColor: colors.dockBg, borderColor: colors.primary },
          ]}
        >
          <Ionicons name="notifications" size={17} color={colors.dockIconActive} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.toastTitle, { color: colors.dockIconActive }]}>
              {toast.title}
            </Text>
            <Text style={[styles.toastBody, { color: colors.dockIcon }]}>
              {toast.body}
            </Text>
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Screen Anchor */}
        <View style={styles.header}>
          <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
            Account &amp; App
          </Text>
          <Text style={[typeScale.screenTitle, { color: colors.text }]}>
            Profile &amp; Settings
          </Text>
        </View>

        {/* 1. Profile Identity Card */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.profileTopRow}>
            <View style={[styles.monogram, { backgroundColor: colors.primary }]}>
              <Text
                style={[
                  styles.monogramLetter,
                  { color: colors.textOnPrimary, fontFamily: SERIF_FONT },
                ]}
              >
                {initialLetter}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              {editingName ? (
                <View style={styles.nameEditRow}>
                  <TextInput
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    onSubmitEditing={handleSaveName}
                    autoFocus
                    style={[
                      styles.nameInput,
                      {
                        color: colors.text,
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.borderStrong,
                      },
                      Platform.OS === 'web' && { outlineStyle: 'none' },
                    ]}
                  />
                  <Pressable
                    onPress={handleSaveName}
                    style={[styles.saveMiniBtn, { backgroundColor: colors.primary }]}
                  >
                    <Ionicons name="checkmark" size={16} color={colors.textOnPrimary} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={[typeScale.cardSerif, { color: colors.text }]}>
                    {user?.name || 'My Pantry'}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setNameDraft(user?.name || 'My Pantry');
                      setEditingName(true);
                    }}
                    style={styles.editPencil}
                    accessibilityLabel="Edit display name"
                  >
                    <Ionicons name="pencil-outline" size={14} color={colors.textSecondary} />
                  </Pressable>
                </View>
              )}

              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        !user?.isGuest && isCloudAvailable
                          ? colors.statusValid
                          : colors.textMuted,
                    },
                  ]}
                />
                <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                  {user?.isGuest
                    ? 'Local Offline Mode'
                    : user?.email || 'Cloud Sync Active'}
                </Text>
              </View>
            </View>
          </View>

          {/* Mini Profile Pantry Stats */}
          <View
            style={[
              styles.profileStatsRow,
              { borderTopColor: colors.border, borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.profileStatCol}>
              <Text style={[styles.profileStatNum, { color: colors.text }]}>
                {locations.length}
              </Text>
              <Text style={[styles.profileStatLabel, { color: colors.textSecondary }]}>
                ZONES
              </Text>
            </View>
            <View style={[styles.statSep, { backgroundColor: colors.border }]} />
            <View style={styles.profileStatCol}>
              <Text style={[styles.profileStatNum, { color: colors.text }]}>
                {items.length}
              </Text>
              <Text style={[styles.profileStatLabel, { color: colors.textSecondary }]}>
                BATCHES
              </Text>
            </View>
            <View style={[styles.statSep, { backgroundColor: colors.border }]} />
            <View style={styles.profileStatCol}>
              <Text style={[styles.profileStatNum, { color: colors.text }]}>
                {logs.length}
              </Text>
              <Text style={[styles.profileStatLabel, { color: colors.textSecondary }]}>
                LOGGED
              </Text>
            </View>
          </View>

          {/* Profile Quick Actions */}
          <View style={styles.profileActions}>
            {!user?.isGuest && isCloudAvailable && (
              <Pressable
                onPress={triggerSync}
                style={[styles.profileBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="sync-outline" size={14} color={colors.textOnPrimary} />
                <Text style={[styles.profileBtnText, { color: colors.textOnPrimary }]}>
                  Sync Now
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={signOut}
              style={[
                styles.profileBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons
                name={user?.isGuest ? 'cloud-outline' : 'log-out-outline'}
                size={14}
                color={colors.text}
              />
              <Text style={[styles.profileBtnText, { color: colors.text }]}>
                {user?.isGuest ? 'Sign In to Cloud Sync' : 'Sign Out'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2. PREFERENCES (Grouped Native Settings List) */}
        <Text style={[typeScale.eyebrow, styles.groupEyebrow, { color: colors.textSecondary }]}>
          Preferences
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="contrast-outline"
            title="Appearance"
            value={currentThemeLabel}
            expanded={openPicker === 'theme'}
            onPress={() => togglePicker('theme')}
            colors={colors}
          />
          {openPicker === 'theme' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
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
                          backgroundColor: active
                            ? colors.primary
                            : colors.surfaceElevated,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={14}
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
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="cash-outline"
            title="Currency"
            value={currentCurrencyLabel}
            expanded={openPicker === 'currency'}
            onPress={() => togglePicker('currency')}
            colors={colors}
          />
          {openPicker === 'currency' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
              <View style={styles.chipWrap}>
                {CURRENCY_OPTIONS.map((c) => {
                  const active = settings.currencyCode === c.code;
                  return (
                    <Pressable
                      key={c.code}
                      onPress={() =>
                        updateSettings({
                          currencyCode: c.code,
                          currencySymbol: c.symbol,
                        })
                      }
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
                        {c.symbol} {c.code}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="calendar-outline"
            title="Date Format"
            value={currentDateLabel}
            expanded={openPicker === 'date'}
            onPress={() => togglePicker('date')}
            colors={colors}
          />
          {openPicker === 'date' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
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
                        {fmt.example}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="hourglass-outline"
            title="Expiring Soon Window"
            value={`${settings.defaultAlertDays} days`}
            expanded={openPicker === 'threshold'}
            onPress={() => togglePicker('threshold')}
            colors={colors}
          />
          {openPicker === 'threshold' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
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
                          backgroundColor: active
                            ? colors.primary
                            : colors.surfaceElevated,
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
                        {days}d
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="basket-outline"
            title="Default Storage Zone"
            value={currentDefaultZone}
            expanded={openPicker === 'default_zone'}
            onPress={() => togglePicker('default_zone')}
            colors={colors}
          />
          {openPicker === 'default_zone' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
              <View style={styles.chipWrap}>
                {locations.map((loc) => {
                  const active = settings.defaultLocationId === loc.id;
                  return (
                    <Pressable
                      key={loc.id}
                      onPress={() => updateSettings({ defaultLocationId: loc.id })}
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
                        {loc.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* 3. NOTIFICATIONS & ALERTS */}
        <Text style={[typeScale.eyebrow, styles.groupEyebrow, { color: colors.textSecondary }]}>
          Notifications &amp; Alerts
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="notifications-outline"
            title="Expiration Reminders"
            colors={colors}
            rightElement={
              <Switch
                value={settings.notificationsEnabled}
                onValueChange={(val) => updateSettings({ notificationsEnabled: val })}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor={colors.surfaceElevated}
              />
            }
          />

          {settings.notificationsEnabled && (
            <>
              <View style={[styles.hairline, { backgroundColor: colors.border }]} />

              <SettingRow
                icon="layers-outline"
                title="Reminder Style"
                value={settings.dailyDigestEnabled ? 'Daily Digest' : 'Per-Item'}
                expanded={openPicker === 'notif_style'}
                onPress={() => togglePicker('notif_style')}
                colors={colors}
              />
              {openPicker === 'notif_style' && (
                <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
                  <View style={styles.segmentedRow}>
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
                </View>
              )}

              <View style={[styles.hairline, { backgroundColor: colors.border }]} />

              <SettingRow
                icon="time-outline"
                title="Reminder Time"
                value={formatHourLabel(settings.dailyDigestHour)}
                expanded={openPicker === 'notif_time'}
                onPress={() => togglePicker('notif_time')}
                colors={colors}
              />
              {openPicker === 'notif_time' && (
                <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
                  <View style={styles.chipWrap}>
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
                </View>
              )}

              <View style={[styles.hairline, { backgroundColor: colors.border }]} />

              {/* Compact Digest Preview + Send Test Action */}
              <View style={styles.digestPreviewRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.digestPreviewLabel, { color: colors.textSecondary }]}>
                    {settings.dailyDigestEnabled
                      ? `NEXT DIGEST · ${formatHourLabel(settings.dailyDigestHour)}`
                      : `SCHEDULED TRIGGERS (${notificationPlan.perItemTriggers.length})`}
                  </Text>
                  <Text style={[typeScale.meta, { color: colors.text, marginTop: 2 }]}>
                    {settings.dailyDigestEnabled
                      ? notificationPlan.digest.body
                      : notificationPlan.perItemTriggers[0]?.body ||
                        'No upcoming future triggers yet.'}
                  </Text>
                </View>
                <Pressable
                  onPress={handleTestNotification}
                  style={[styles.miniPillBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.miniPillText, { color: colors.textOnPrimary }]}>
                    Test
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {/* 4. DATA & STORAGE */}
        <Text style={[typeScale.eyebrow, styles.groupEyebrow, { color: colors.textSecondary }]}>
          Data &amp; Storage
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="cloud-outline"
            title="Cloud Sync (Supabase)"
            value={isCloudAvailable ? syncState.status : 'Not Connected'}
            expanded={openPicker === 'cloud_info'}
            onPress={() => togglePicker('cloud_info')}
            colors={colors}
          />
          {openPicker === 'cloud_info' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
              <Text style={[typeScale.meta, { color: colors.textSecondary, lineHeight: 18 }]}>
                {isCloudAvailable
                  ? 'Connected to Supabase. Every edit saves locally first and syncs automatically.'
                  : 'Copy .env.example to .env, add your Supabase URL & Anon Key, and run supabase/schema.sql to sync across devices.'}
              </Text>
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="download-outline"
            title="Export Backup (CSV)"
            value="Download"
            onPress={handleExportBackup}
            colors={colors}
          />

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="trash-bin-outline"
            title="Clear Activity History"
            value={`${logs.length} logs`}
            onPress={() => setConfirmAction('clear_history')}
            colors={colors}
          />

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="refresh-outline"
            title="Reset Pantry Data"
            danger
            onPress={() => setConfirmAction('reset_all')}
            colors={colors}
          />

          {confirmAction && (
            <View
              style={[
                styles.confirmBox,
                {
                  backgroundColor: colors.statusExpiredBg,
                  borderTopColor: colors.statusExpiredBorder,
                },
              ]}
            >
              <Text style={[typeScale.meta, { color: colors.statusExpired, flex: 1 }]}>
                {confirmAction === 'clear_history'
                  ? 'Delete all consumed & discarded history logs?'
                  : 'Reset all zones, items, and logs back to starter data?'}
              </Text>
              <Pressable onPress={() => setConfirmAction(null)} style={styles.confirmCancel}>
                <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmDanger}
                style={[styles.confirmGo, { backgroundColor: colors.statusExpired }]}
              >
                <Text style={styles.confirmGoText}>Confirm</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* 5. ABOUT EXPIRA */}
        <Text style={[typeScale.eyebrow, styles.groupEyebrow, { color: colors.textSecondary }]}>
          About Expira
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="shield-checkmark-outline"
            title="Privacy & Offline Storage"
            expanded={openPicker === 'privacy'}
            onPress={() => togglePicker('privacy')}
            colors={colors}
          />
          {openPicker === 'privacy' && (
            <View style={[styles.drawer, { backgroundColor: colors.surfaceAccent }]}>
              <Text style={[typeScale.meta, { color: colors.textSecondary, lineHeight: 18 }]}>
                Expira stores your inventory directly on your device so it works with zero
                internet. Barcode lookups query Open Food Facts and cache results locally.
              </Text>
            </View>
          )}

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <SettingRow
            icon="information-circle-outline"
            title="App Version"
            value="1.0.0"
            colors={colors}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toastBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  toastBody: {
    fontSize: 11.5,
    marginTop: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 96,
  },
  header: {
    marginBottom: 16,
  },
  profileCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  monogram: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramLetter: {
    fontSize: 22,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editPencil: {
    padding: 4,
  },
  nameEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 14,
  },
  saveMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  profileStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  profileStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  profileStatNum: {
    fontSize: 16,
    fontWeight: '700',
  },
  profileStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 2,
  },
  statSep: {
    width: 1,
    height: 24,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  profileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  profileBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  groupEyebrow: {
    marginBottom: 8,
    marginLeft: 2,
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowValue: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  hairline: {
    height: 1,
    marginLeft: 58,
  },
  drawer: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  digestPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  digestPreviewLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1,
  },
  miniPillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  miniPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  confirmBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
  },
  confirmCancel: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  confirmCancelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  confirmGo: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  confirmGoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F5F0E6',
  },
});
