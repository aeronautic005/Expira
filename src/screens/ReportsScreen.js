import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { BotanicalWatermark } from '../components/BotanicalWatermark';
import { StatusBadge } from '../components/StatusBadge';
import { ImpactGauge, MonthlyTrendChart } from '../components/ReportCharts';
import { exportReportCSV, exportReportPDF } from '../services/reportExport';
import { getItemImageSource } from '../assets/media';
import {
  formatDisplayDate,
  formatRelativeExpiry,
  getDaysRemaining,
} from '../utils/expiry';

export function ReportsScreen({ onSelectItem }) {
  const { colors, isDark } = useTheme();
  const { locations, items, logs, summary } = useInventory();
  const { settings, formatMoney } = useSettings();

  const [sectionTab, setSectionTab] = useState('trends'); // 'trends' | 'upcoming' | 'history'
  const [windowDays, setWindowDays] = useState(7); // 7 | 30
  const [historyFilter, setHistoryFilter] = useState('ALL'); // 'ALL' | 'CONSUMED' | 'DISCARDED'
  const [exportNotice, setExportNotice] = useState('');
  const [exporting, setExporting] = useState(false);

  const stats = useMemo(() => {
    let consumedCount = 0;
    let discardedCount = 0;
    let savedValue = 0;
    let wastedValue = 0;

    for (const entry of logs) {
      if (entry.action === 'CONSUMED') {
        consumedCount += entry.quantity;
        savedValue += Number(entry.estimated_value) || 0;
      } else {
        discardedCount += entry.quantity;
        wastedValue += Number(entry.estimated_value) || 0;
      }
    }

    const totalLogged = consumedCount + discardedCount;
    const savedPct = totalLogged > 0 ? Math.round((consumedCount / totalLogged) * 100) : 0;

    return { consumedCount, discardedCount, savedValue, wastedValue, totalLogged, savedPct };
  }, [logs]);

  // Storage Zone Stock Breakdown for Trends tab
  const zoneBreakdown = useMemo(() => {
    const map = {};
    for (const loc of locations) {
      map[loc.id] = { id: loc.id, name: loc.name, count: 0, value: 0 };
    }
    for (const item of items) {
      const bucket = map[item.location_id];
      if (!bucket) continue;
      bucket.count += 1;
      bucket.value += (Number(item.unit_price) || 0) * Math.max(1, item.quantity || 1);
    }
    const list = Object.values(map)
      .filter((z) => z.count > 0)
      .sort((a, b) => b.count - a.count);
    const maxCount = Math.max(1, ...list.map((z) => z.count));
    return { list, maxCount };
  }, [locations, items]);

  const upcomingItems = useMemo(() => {
    return items.filter((item) => {
      const days = getDaysRemaining(item.expiry_date);
      return days >= 0 && days <= windowDays;
    });
  }, [items, windowDays]);

  const filteredLogs = useMemo(() => {
    if (historyFilter === 'ALL') return logs;
    return logs.filter((entry) => entry.action === historyFilter);
  }, [logs, historyFilter]);

  const showToast = (msg) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(''), 4000);
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await exportReportCSV({ items, logs, settings });
      showToast(`Exported CSV (${res.filename})`);
    } catch {
      showToast('Unable to export CSV right now.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await exportReportPDF({ items, logs, summary, stats, settings });
      showToast('PDF report ready!');
    } catch {
      showToast('Unable to generate PDF right now.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader />

      {Boolean(exportNotice) && (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: colors.dockBg, borderColor: colors.primary },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={colors.dockIconActive} />
          <Text style={[styles.noticeText, { color: colors.dockIconActive }]}>
            {exportNotice}
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Screen Anchor + Botanical Watermark */}
        <View style={styles.editorialHeader}>
          <BotanicalWatermark
            color={colors.primary}
            opacity={0.14}
            size={104}
            style={styles.headerLeaf}
          />
          <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
            Insights &amp; Ledger
          </Text>
          <Text style={[typeScale.screenTitle, { color: colors.text }]}>
            Reports &amp; Impact
          </Text>
          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 4 }]}>
            Your consumption efficiency, pantry value, and exportable records.
          </Text>
        </View>

        {/* 1. Creative Forest-Olive Editorial Impact Centerpiece */}
        <View
          style={[
            styles.impactHero,
            { backgroundColor: isDark ? '#232A1E' : '#3B4431' },
          ]}
        >
          <BotanicalWatermark
            color="#EFE9DF"
            opacity={0.11}
            size={155}
            style={styles.impactLeaf}
          />

          <View style={styles.impactHeaderRow}>
            <Text style={styles.impactEyebrow}>EFFICIENCY SCORE</Text>
            <View style={styles.impactPill}>
              <Text style={styles.impactPillText}>
                {stats.totalLogged} {stats.totalLogged === 1 ? 'LOGGED' : 'LOGGED'}
              </Text>
            </View>
          </View>

          <ImpactGauge
            consumed={stats.consumedCount}
            discarded={stats.discardedCount}
          />

          {/* 3-Column Frosted Cream Metric Strip */}
          <View style={styles.impactMetrics}>
            <View style={styles.impactMetricCol}>
              <Text style={styles.impactMetricLabel}>SAVED</Text>
              <Text style={[styles.impactMetricVal, { color: '#B7CE9E' }]}>
                {formatMoney(stats.savedValue)}
              </Text>
              <Text style={styles.impactMetricSub}>
                {stats.consumedCount} used
              </Text>
            </View>

            <View style={styles.impactMetricSep} />

            <View style={styles.impactMetricCol}>
              <Text style={styles.impactMetricLabel}>WASTED</Text>
              <Text style={[styles.impactMetricVal, { color: '#E89587' }]}>
                {formatMoney(stats.wastedValue)}
              </Text>
              <Text style={styles.impactMetricSub}>
                {stats.discardedCount} discarded
              </Text>
            </View>

            <View style={styles.impactMetricSep} />

            <View style={styles.impactMetricCol}>
              <Text style={styles.impactMetricLabel}>ACTIVE</Text>
              <Text style={[styles.impactMetricVal, { color: '#EFE9DF' }]}>
                {summary.total}
              </Text>
              <Text style={styles.impactMetricSub}>
                {summary.total === 1 ? 'batch' : 'batches'}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Clean Segmented Section Switcher */}
        <View
          style={[
            styles.tabBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {[
            { key: 'trends', label: 'Trends' },
            { key: 'upcoming', label: `Upcoming (${upcomingItems.length})` },
            { key: 'history', label: `History (${logs.length})` },
          ].map((tab) => {
            const active = sectionTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setSectionTab(tab.key)}
                style={[
                  styles.tabItem,
                  active && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? colors.textOnPrimary : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* TAB A: TRENDS & ZONE BREAKDOWN */}
        {sectionTab === 'trends' && (
          <>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={[typeScale.cardSerif, { color: colors.text }]}>
                    6-Month Activity
                  </Text>
                  <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 2 }]}>
                    Monthly consumed vs. discarded units
                  </Text>
                </View>
                <View style={styles.miniLegend}>
                  <View style={styles.miniLegendItem}>
                    <View style={[styles.dot, { backgroundColor: colors.statusValid }]} />
                    <Text style={[styles.miniLegendText, { color: colors.textSecondary }]}>
                      Used
                    </Text>
                  </View>
                  <View style={styles.miniLegendItem}>
                    <View style={[styles.dot, { backgroundColor: colors.statusExpired }]} />
                    <Text style={[styles.miniLegendText, { color: colors.textSecondary }]}>
                      Waste
                    </Text>
                  </View>
                </View>
              </View>
              <MonthlyTrendChart logs={logs} />
            </View>

            {/* Storage Zone Breakdown */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[typeScale.cardSerif, { color: colors.text }]}>
                Inventory by Zone
              </Text>
              <Text
                style={[
                  typeScale.meta,
                  { color: colors.textSecondary, marginTop: 2, marginBottom: 14 },
                ]}
              >
                Distribution of active batches across your shelves
              </Text>

              {zoneBreakdown.list.length === 0 ? (
                <Text style={[typeScale.meta, { color: colors.textMuted }]}>
                  No active batches yet.
                </Text>
              ) : (
                zoneBreakdown.list.map((z) => {
                  const pctWidth = Math.max(
                    12,
                    Math.round((z.count / zoneBreakdown.maxCount) * 100)
                  );
                  return (
                    <View key={z.id} style={styles.zoneBarRow}>
                      <View style={styles.zoneBarTop}>
                        <Text style={[typeScale.zoneTitle, { color: colors.text }]}>
                          {z.name}
                        </Text>
                        <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                          {z.count} {z.count === 1 ? 'batch' : 'batches'}
                          {z.value > 0 ? ` · ${formatMoney(z.value)}` : ''}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.zoneTrack,
                          { backgroundColor: colors.surfaceElevated },
                        ]}
                      >
                        <View
                          style={[
                            styles.zoneFill,
                            { width: `${pctWidth}%`, backgroundColor: colors.primary },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}

        {/* TAB B: UPCOMING EXPIRATIONS (7d / 30d) */}
        {sectionTab === 'upcoming' && (
          <View style={styles.tabPanel}>
            <View style={styles.subFilterRow}>
              <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                Horizon
              </Text>
              <View style={styles.pillGroup}>
                {[7, 30].map((days) => {
                  const active = windowDays === days;
                  return (
                    <Pressable
                      key={days}
                      onPress={() => setWindowDays(days)}
                      style={[
                        styles.windowChip,
                        {
                          backgroundColor: active ? colors.primary : 'transparent',
                          borderColor: active ? colors.primary : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typeScale.pillLabel,
                          { color: active ? colors.textOnPrimary : colors.textSecondary },
                        ]}
                      >
                        Next {days}d
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {upcomingItems.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <BotanicalWatermark color={colors.primary} opacity={0.3} size={56} />
                <Text style={[typeScale.cardSerif, { color: colors.text, marginTop: 6 }]}>
                  Smooth sailing ahead.
                </Text>
                <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 4 }]}>
                  Nothing expiring in the next {windowDays} days.
                </Text>
              </View>
            ) : (
              upcomingItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectItem && onSelectItem(item)}
                  style={({ pressed }) => [
                    styles.upcomingCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.92 },
                  ]}
                >
                  <Image
                    source={getItemImageSource(item)}
                    style={styles.upcomingThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typeScale.itemTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.product?.name}
                    </Text>
                    <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 2 }]}>
                      {item.location?.name} · {item.quantity} {item.unit} ·{' '}
                      {formatDisplayDate(item.expiry_date, settings.dateFormat)}
                    </Text>
                  </View>
                  <StatusBadge
                    status={item.status}
                    label={formatRelativeExpiry(item.expiry_date)}
                    compact
                  />
                </Pressable>
              ))
            )}
          </View>
        )}

        {/* TAB C: CONSUMPTION & WASTE AUDIT HISTORY */}
        {sectionTab === 'history' && (
          <View style={styles.tabPanel}>
            <View style={styles.subFilterRow}>
              <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                Filter Log
              </Text>
              <View style={styles.pillGroup}>
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'CONSUMED', label: 'Consumed' },
                  { key: 'DISCARDED', label: 'Discarded' },
                ].map((opt) => {
                  const active = historyFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setHistoryFilter(opt.key)}
                      style={[
                        styles.windowChip,
                        {
                          backgroundColor: active ? colors.primary : 'transparent',
                          borderColor: active ? colors.primary : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typeScale.pillLabel,
                          { color: active ? colors.textOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {filteredLogs.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[typeScale.cardSerif, { color: colors.text }]}>
                  No logged entries yet.
                </Text>
                <Text
                  style={[
                    typeScale.meta,
                    { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
                  ]}
                >
                  Mark items Consumed or Discarded from Watchlist or Home to populate your ledger.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.ledgerBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {filteredLogs.slice(0, 20).map((entry, idx) => {
                  const isConsumed = entry.action === 'CONSUMED';
                  return (
                    <View key={entry.id}>
                      {idx > 0 && (
                        <View
                          style={[styles.ledgerSep, { backgroundColor: colors.border }]}
                        />
                      )}
                      <View style={styles.historyRow}>
                        <View
                          style={[
                            styles.logIcon,
                            {
                              backgroundColor: isConsumed
                                ? colors.statusValidBg
                                : colors.statusExpiredBg,
                            },
                          ]}
                        >
                          <Ionicons
                            name={isConsumed ? 'checkmark' : 'trash-outline'}
                            size={15}
                            color={
                              isConsumed ? colors.statusValid : colors.statusExpired
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[typeScale.zoneTitle, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {entry.product?.name || 'Pantry Item'}
                          </Text>
                          <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                            {isConsumed ? 'Consumed' : 'Discarded'} · Qty {entry.quantity} ·{' '}
                            {formatDisplayDate(entry.logged_at, settings.dateFormat)}
                          </Text>
                        </View>
                        {Number(entry.estimated_value) > 0 && (
                          <Text
                            style={[
                              styles.logValue,
                              {
                                color: isConsumed
                                  ? colors.statusValid
                                  : colors.statusExpired,
                              },
                            ]}
                          >
                            {isConsumed ? '+' : '-'}
                            {formatMoney(entry.estimated_value)}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* 3. Dedicated Compact Export Studio Footer Card */}
        <View
          style={[
            styles.exportCard,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 3 }]}>
              Export Studio
            </Text>
            <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
              Download your inventory &amp; audit ledger.
            </Text>
          </View>

          <View style={styles.exportBtns}>
            <Pressable
              onPress={handleExportCSV}
              disabled={exporting}
              style={({ pressed }) => [
                styles.exportPill,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="document-text-outline" size={14} color={colors.text} />
              <Text style={[typeScale.pillLabel, { color: colors.text }]}>CSV</Text>
            </Pressable>

            <Pressable
              onPress={handleExportPDF}
              disabled={exporting}
              style={({ pressed }) => [
                styles.exportPill,
                { backgroundColor: colors.primary, borderColor: colors.primary },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="print-outline" size={14} color={colors.textOnPrimary} />
              <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
                PDF
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  noticeBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 96,
  },
  editorialHeader: {
    marginBottom: 18,
    position: 'relative',
    paddingRight: 48,
  },
  headerLeaf: {
    position: 'absolute',
    right: -12,
    top: -12,
  },
  impactHero: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    marginBottom: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  impactLeaf: {
    position: 'absolute',
    right: -24,
    top: -18,
  },
  impactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  impactEyebrow: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: 'rgba(239, 233, 223, 0.72)',
  },
  impactPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 233, 223, 0.12)',
  },
  impactPillText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: '#EFE9DF',
  },
  impactMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(239, 233, 223, 0.16)',
  },
  impactMetricCol: {
    flex: 1,
    alignItems: 'center',
  },
  impactMetricLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: 'rgba(239, 233, 223, 0.62)',
    marginBottom: 3,
  },
  impactMetricVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  impactMetricSub: {
    fontSize: 10.5,
    color: 'rgba(239, 233, 223, 0.58)',
    marginTop: 2,
  },
  impactMetricSep: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(239, 233, 223, 0.16)',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginBottom: 16,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  miniLegend: {
    gap: 4,
    alignItems: 'flex-end',
  },
  miniLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniLegendText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  zoneBarRow: {
    marginBottom: 12,
  },
  zoneBarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  zoneTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  zoneFill: {
    height: '100%',
    borderRadius: 4,
  },
  tabPanel: {
    marginBottom: 14,
  },
  subFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  windowChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
  upcomingThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  ledgerBox: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  ledgerSep: {
    height: 1,
    marginLeft: 56,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  logIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
  },
  exportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  exportBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  exportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
});
