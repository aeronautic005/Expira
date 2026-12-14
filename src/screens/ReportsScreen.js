import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusBadge } from '../components/StatusBadge';
import { DonutChart, MonthlyTrendChart } from '../components/ReportCharts';
import { exportReportCSV, exportReportPDF } from '../services/reportExport';
import {
  formatDisplayDate,
  formatRelativeExpiry,
  getDaysRemaining,
} from '../utils/expiry';

export function ReportsScreen() {
  const { colors } = useTheme();
  const { items, logs, summary } = useInventory();
  const { settings, formatMoney } = useSettings();

  const [windowDays, setWindowDays] = useState(7); // 7 | 30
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

  const upcomingItems = useMemo(() => {
    return items.filter((item) => {
      const days = getDaysRemaining(item.expiry_date);
      return days >= 0 && days <= windowDays;
    });
  }, [items, windowDays]);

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

      <View style={styles.header}>
        <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
          Insights &amp; Exports
        </Text>
        <Text style={[typeScale.screenTitle, { color: colors.text }]}>
          Reports &amp; Impact
        </Text>
        <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 3 }]}>
          Track your savings ratio, monthly trends, and upcoming expirations.
        </Text>
      </View>

      {Boolean(exportNotice) && (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: colors.dockBg, borderColor: colors.primary },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={colors.secondary} />
          <Text style={[styles.noticeText, { color: colors.dockIconActive }]}>
            {exportNotice}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Export Action Row */}
        <View style={styles.exportRow}>
          <Pressable
            onPress={handleExportCSV}
            disabled={exporting}
            style={[
              styles.exportBtn,
              { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
            ]}
          >
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Text style={[styles.exportBtnText, { color: colors.primary }]}>
              Export CSV
            </Text>
          </Pressable>

          <Pressable
            onPress={handleExportPDF}
            disabled={exporting}
            style={[styles.exportBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
          >
            <Ionicons name="print-outline" size={16} color={colors.textOnPrimary} />
            <Text style={[styles.exportBtnText, { color: colors.textOnPrimary }]}>
              Export PDF
            </Text>
          </Pressable>
        </View>

        {/* Consumed vs. Discarded Donut Chart */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typeScale.cardSerif, { color: colors.text }]}>
            Consumed vs. Discarded
          </Text>
          <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 2, marginBottom: 14 }]}>
            {stats.totalLogged > 0
              ? `${stats.totalLogged} total units resolved`
              : 'Resolve items to populate your savings ratio'}
          </Text>
          <DonutChart
            consumed={stats.consumedCount}
            discarded={stats.discardedCount}
          />
        </View>

        {/* Financial Impact Row */}
        <View style={styles.row}>
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: colors.statusValidBg,
                borderColor: colors.statusValidBorder,
              },
            ]}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.statusValid} />
            <Text style={[styles.metricValue, { color: colors.statusValid }]}>
              {formatMoney(stats.savedValue)}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Value Saved
            </Text>
          </View>

          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={20} color={colors.statusExpired} />
            <Text style={[styles.metricValue, { color: colors.statusExpired }]}>
              {formatMoney(stats.wastedValue)}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Value Wasted
            </Text>
          </View>
        </View>

        {/* 6-Month Waste Trend Bar Chart */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typeScale.cardSerif, { color: colors.text }]}>
            6-Month Activity Trend
          </Text>
          <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 2, marginBottom: 12 }]}>
            Sage = Consumed · Terracotta = Discarded
          </Text>
          <MonthlyTrendChart logs={logs} />
        </View>

        {/* Upcoming Expirations (Next 7 / 30 Days Filter) */}
        <View style={styles.sectionHeader}>
          <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
            Upcoming Expirations ({upcomingItems.length})
          </Text>
          <View style={styles.windowToggle}>
            {[7, 30].map((days) => {
              const active = windowDays === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => setWindowDays(days)}
                  style={[
                    styles.windowChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.windowChipText,
                      { color: active ? colors.textOnPrimary : colors.textSecondary },
                    ]}
                  >
                    {days}d
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {upcomingItems.length === 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              Nothing expiring within the next {windowDays} days!
            </Text>
          </View>
        ) : (
          upcomingItems.map((item) => (
            <View
              key={item.id}
              style={[
                styles.logRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.logTitle, { color: colors.text }]}>
                  {item.product?.name}
                </Text>
                <Text style={[styles.logMeta, { color: colors.textSecondary }]}>
                  {item.location?.name} · {item.quantity} {item.unit} ·{' '}
                  {formatDisplayDate(item.expiry_date, settings.dateFormat)}
                </Text>
              </View>
              <StatusBadge
                status={item.status}
                label={formatRelativeExpiry(item.expiry_date)}
                compact
              />
            </View>
          ))
        )}

        {/* Recent Consumption & Waste Activity Log */}
        <Text style={[typeScale.eyebrow, { color: colors.textSecondary, marginTop: 18, marginBottom: 10 }]}>
          Recent Activity ({logs.length})
        </Text>
        {logs.length === 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              No consumed or discarded items logged yet. Step an item down to 0 or tap
              Mark Consumed / Discarded on Product Details to log activity.
            </Text>
          </View>
        ) : (
          logs.slice(0, 15).map((entry) => {
            const isConsumed = entry.action === 'CONSUMED';
            return (
              <View
                key={entry.id}
                style={[
                  styles.logRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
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
                    name={isConsumed ? 'checkmark-circle' : 'trash'}
                    size={18}
                    color={isConsumed ? colors.statusValid : colors.statusExpired}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.logTitle, { color: colors.text }]}>
                    {entry.product?.name || 'Pantry Item'}
                  </Text>
                  <Text style={[styles.logMeta, { color: colors.textSecondary }]}>
                    {isConsumed ? 'Consumed' : 'Discarded'} · Qty {entry.quantity} ·{' '}
                    {formatDisplayDate(entry.logged_at, settings.dateFormat)}
                  </Text>
                </View>
                {Number(entry.estimated_value) > 0 && (
                  <Text
                    style={[
                      styles.logValue,
                      { color: isConsumed ? colors.statusValid : colors.statusExpired },
                    ]}
                  >
                    {isConsumed ? '+' : '-'}
                    {formatMoney(entry.estimated_value)}
                  </Text>
                )}
              </View>
            );
          })
        )}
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
  noticeBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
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
    paddingTop: 14,
    paddingBottom: 110,
  },
  exportRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 12,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 8,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  windowToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  windowChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  windowChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  logIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  logMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  logValue: {
    fontSize: 13,
    fontWeight: '800',
  },
});
