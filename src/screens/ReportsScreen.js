import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT, typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusBadge } from '../components/StatusBadge';
import { MonthlyTrendChart } from '../components/ReportCharts';
import { exportReportCSV, exportReportPDF } from '../services/reportExport';
import { getItemImageSource, getZoneImageSource } from '../assets/media';
import {
  EXPIRY_STATUS,
  formatDisplayDate,
  formatRelativeExpiry,
  getDaysRemaining,
} from '../utils/expiry';

export function ReportsScreen({ onSelectItem, onOpenLocation }) {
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
      map[loc.id] = {
        id: loc.id,
        location: loc,
        name: loc.name,
        count: 0,
        value: 0,
        atRisk: 0,
      };
    }
    let totalCount = 0;
    let totalValue = 0;
    for (const item of items) {
      const bucket = map[item.location_id];
      if (!bucket) continue;
      const batchVal = (Number(item.unit_price) || 0) * Math.max(1, item.quantity || 1);
      bucket.count += 1;
      bucket.value += batchVal;
      if (
        item.status === EXPIRY_STATUS.EXPIRED ||
        item.status === EXPIRY_STATUS.EXPIRING_SOON
      ) {
        bucket.atRisk += 1;
      }
      totalCount += 1;
      totalValue += batchVal;
    }
    const list = Object.values(map)
      .filter((z) => z.count > 0)
      .sort((a, b) => b.count - a.count || b.value - a.value);
    return { list, totalCount, totalValue };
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
        {/* Editorial Screen Anchor */}
        <View style={styles.editorialHeader}>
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

        {/* 1. Clean Editorial Efficiency Score Card */}
        <View
          style={[
            styles.impactHero,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Top Header Row: Eyebrow Left + Rank Pill Right */}
          <View style={styles.scoreHeaderRow}>
            <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
              Efficiency Score
            </Text>
            <View
              style={[
                styles.rankBadge,
                {
                  backgroundColor:
                    stats.totalLogged === 0
                      ? colors.surfaceAccent
                      : stats.savedPct >= 75
                      ? colors.statusValidBg
                      : stats.savedPct >= 45
                      ? colors.statusSoonBg
                      : colors.statusExpiredBg,
                  borderColor:
                    stats.totalLogged === 0
                      ? colors.borderStrong
                      : stats.savedPct >= 75
                      ? colors.statusValidBorder
                      : stats.savedPct >= 45
                      ? colors.statusSoonBorder
                      : colors.statusExpiredBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.rankBadgeText,
                  {
                    color:
                      stats.totalLogged === 0
                        ? colors.textSecondary
                        : stats.savedPct >= 75
                        ? colors.statusValid
                        : stats.savedPct >= 45
                        ? colors.statusSoon
                        : colors.statusExpired,
                  },
                ]}
              >
                {stats.totalLogged === 0
                  ? 'READY TO TRACK'
                  : stats.savedPct >= 75
                  ? 'MINDFUL KEEPER'
                  : stats.savedPct >= 45
                  ? 'STEADY PROGRESS'
                  : 'RESCUE FOCUS'}
              </Text>
            </View>
          </View>

          {/* Big Serif Percentage + Full-Width Insight Copy */}
          <Text
            style={[
              styles.scoreBigNum,
              { color: colors.text, fontFamily: SERIF_FONT },
            ]}
          >
            {stats.totalLogged > 0 ? `${stats.savedPct}%` : '—'}
          </Text>
          <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 4 }]}>
            {stats.totalLogged === 0
              ? 'Finish or discard items to measure your pantry efficiency.'
              : stats.consumedCount > 0
              ? `${stats.consumedCount} of ${stats.totalLogged} finished units used in time.`
              : `${stats.discardedCount} ${
                  stats.discardedCount === 1 ? 'unit' : 'units'
                } discarded — use Watchlist to rescue the next batch.`}
          </Text>

          {/* Proportional Split Ratio Bar */}
          <View style={styles.ratioBlock}>
            <View
              style={[
                styles.ratioTrack,
                { backgroundColor: colors.surfaceAccent },
              ]}
            >
              {stats.totalLogged > 0 ? (
                <>
                  {stats.consumedCount > 0 && (
                    <View
                      style={[
                        styles.ratioSeg,
                        {
                          flex: stats.consumedCount,
                          backgroundColor: colors.statusValid,
                        },
                      ]}
                    />
                  )}
                  {stats.discardedCount > 0 && (
                    <View
                      style={[
                        styles.ratioSeg,
                        {
                          flex: stats.discardedCount,
                          backgroundColor: colors.statusExpired,
                        },
                      ]}
                    />
                  )}
                </>
              ) : null}
            </View>

            <View style={styles.ratioCaptionRow}>
              <View style={styles.ratioCaptionItem}>
                <View style={[styles.dot, { backgroundColor: colors.statusValid }]} />
                <Text style={[styles.ratioCaptionText, { color: colors.textSecondary }]}>
                  Saved {stats.totalLogged > 0 ? `${stats.savedPct}%` : '0%'}
                </Text>
              </View>
              <View style={styles.ratioCaptionItem}>
                <View style={[styles.dot, { backgroundColor: colors.statusExpired }]} />
                <Text style={[styles.ratioCaptionText, { color: colors.textSecondary }]}>
                  Wasted{' '}
                  {stats.totalLogged > 0 ? `${100 - stats.savedPct}%` : '0%'}
                </Text>
              </View>
            </View>
          </View>

          {/* Clean Hairline 3-Column Financial Footer */}
          <View style={[styles.impactMetrics, { borderTopColor: colors.borderStrong }]}>
            <View style={styles.impactMetricCol}>
              <Text style={[styles.impactMetricLabel, { color: colors.textSecondary }]}>
                SAVED
              </Text>
              <Text style={[styles.impactMetricVal, { color: colors.statusValid }]}>
                {formatMoney(stats.savedValue)}
              </Text>
              <Text style={[styles.impactMetricSub, { color: colors.textMuted }]}>
                {stats.consumedCount} used
              </Text>
            </View>

            <View style={[styles.impactMetricSep, { backgroundColor: colors.borderStrong }]} />

            <View style={styles.impactMetricCol}>
              <Text style={[styles.impactMetricLabel, { color: colors.textSecondary }]}>
                WASTED
              </Text>
              <Text style={[styles.impactMetricVal, { color: colors.statusExpired }]}>
                {formatMoney(stats.wastedValue)}
              </Text>
              <Text style={[styles.impactMetricSub, { color: colors.textMuted }]}>
                {stats.discardedCount} discarded
              </Text>
            </View>

            <View style={[styles.impactMetricSep, { backgroundColor: colors.borderStrong }]} />

            <View style={styles.impactMetricCol}>
              <Text style={[styles.impactMetricLabel, { color: colors.textSecondary }]}>
                ACTIVE
              </Text>
              <Text style={[styles.impactMetricVal, { color: colors.text }]}>
                {summary.total}
              </Text>
              <Text style={[styles.impactMetricSub, { color: colors.textMuted }]}>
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
                <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                  6-Month Activity
                </Text>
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

            {/* Redesigned Storage Zone Breakdown Card */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                  Inventory by Zone
                </Text>
                {zoneBreakdown.totalValue > 0 && (
                  <View
                    style={[
                      styles.totalValuePill,
                      {
                        backgroundColor: colors.surfaceAccent,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.totalValuePillText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatMoney(zoneBreakdown.totalValue)} TOTAL
                    </Text>
                  </View>
                )}
              </View>

              {zoneBreakdown.list.length === 0 ? (
                <Text style={[typeScale.meta, { color: colors.textMuted }]}>
                  No active batches yet.
                </Text>
              ) : (
                zoneBreakdown.list.map((z, idx) => {
                  const sharePct =
                    zoneBreakdown.totalCount > 0
                      ? Math.round((z.count / zoneBreakdown.totalCount) * 100)
                      : 0;
                  const zoneImg = getZoneImageSource(z.location);

                  return (
                    <View key={z.id}>
                      {idx > 0 && (
                        <View
                          style={[
                            styles.zoneDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                      )}
                      <Pressable
                        onPress={() => onOpenLocation && onOpenLocation(z.location)}
                        style={({ pressed }) => [
                          styles.zoneRow,
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <View
                          style={[
                            styles.zoneThumbWrap,
                            {
                              borderColor: colors.borderStrong,
                              backgroundColor: colors.surfaceAccent,
                            },
                          ]}
                        >
                          {zoneImg ? (
                            <Image
                              source={zoneImg}
                              style={styles.zoneThumbImg}
                              resizeMode="cover"
                            />
                          ) : (
                            <Ionicons
                              name={z.location?.icon_name || 'cube-outline'}
                              size={16}
                              color={colors.primary}
                            />
                          )}
                        </View>

                        <View style={{ flex: 1 }}>
                          <View style={styles.zoneBarTop}>
                            <View style={styles.zoneNameGroup}>
                              <Text style={[typeScale.zoneTitle, { color: colors.text }]}>
                                {z.name}
                              </Text>
                              {z.atRisk > 0 && (
                                <View
                                  style={[
                                    styles.zoneRiskDot,
                                    { backgroundColor: colors.statusSoon },
                                  ]}
                                />
                              )}
                            </View>
                            <Text style={[styles.zoneSharePct, { color: colors.text }]}>
                              {sharePct}%
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.zoneTrack,
                              { backgroundColor: colors.surfaceAccent },
                            ]}
                          >
                            <View
                              style={[
                                styles.zoneFill,
                                {
                                  width: `${Math.max(8, sharePct)}%`,
                                  backgroundColor: colors.secondary,
                                },
                              ]}
                            />
                          </View>

                          <Text
                            style={[
                              styles.zoneSubMeta,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {z.count} {z.count === 1 ? 'batch' : 'batches'}
                            {z.value > 0 ? ` · ${formatMoney(z.value)}` : ''}
                            {z.atRisk > 0 ? ` · ${z.atRisk} expiring` : ''}
                          </Text>
                        </View>

                        <Ionicons
                          name="chevron-forward"
                          size={15}
                          color={colors.textMuted}
                        />
                      </Pressable>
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
                <Ionicons name="checkmark-circle-outline" size={26} color={colors.primary} />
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
  },
  impactHero: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    marginBottom: 18,
  },
  scoreHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scoreBigNum: {
    fontSize: 42,
    lineHeight: 46,
    fontWeight: '400',
  },
  rankBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rankBadgeText: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  ratioBlock: {
    marginTop: 16,
  },
  ratioTrack: {
    height: 9,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 3,
  },
  ratioSeg: {
    height: '100%',
    borderRadius: 999,
  },
  ratioCaptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  ratioCaptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratioCaptionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  impactMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  impactMetricCol: {
    flex: 1,
    alignItems: 'center',
  },
  impactMetricLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 3,
  },
  impactMetricVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  impactMetricSub: {
    fontSize: 10.5,
    marginTop: 2,
  },
  impactMetricSep: {
    width: 1,
    height: 28,
    opacity: 0.65,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  miniLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  totalValuePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  totalValuePillText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  zoneDivider: {
    height: 1,
    marginVertical: 10,
    opacity: 0.75,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  zoneThumbWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  zoneThumbImg: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  zoneNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoneRiskDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  zoneSharePct: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  zoneBarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  zoneTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  zoneFill: {
    height: '100%',
    borderRadius: 3,
  },
  zoneSubMeta: {
    fontSize: 11,
    marginTop: 5,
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
