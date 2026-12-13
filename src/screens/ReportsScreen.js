import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { WaveDivider } from '../components/WaveDivider';
import { formatDisplayDate } from '../utils/expiry';

export function ReportsScreen() {
  const { colors } = useTheme();
  const { logs, summary } = useInventory();
  const { settings, formatMoney } = useSettings();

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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Reports & Impact</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Track consumption vs. waste
        </Text>
      </View>

      <WaveDivider />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Ratio Highlight Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.heroLabel, { color: colors.primary }]}>
            Consumption Rate
          </Text>
          <Text style={[styles.heroPercent, { color: colors.text }]}>
            {stats.totalLogged > 0 ? `${stats.savedPct}%` : '—'}
          </Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            {stats.totalLogged > 0
              ? `${stats.consumedCount} consumed vs ${stats.discardedCount} discarded`
              : 'Finish or discard items using the – stepper to start building your report.'}
          </Text>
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

        {/* Active Inventory Snapshot */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Current Pantry Health
          </Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            {summary.total} active batches tracked · {summary.expiringSoon} expiring soon ·{' '}
            {summary.expired} expired.
          </Text>
          <Text style={[styles.roadmapNote, { color: colors.primary }]}>
            Phase 4 adds interactive donut/trend charts and CSV/PDF export here.
          </Text>
        </View>

        {/* Recent Consumption & Waste Activity Log */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Recent Activity ({logs.length})
        </Text>
        {logs.length === 0 ? (
          <View
            style={[
              styles.infoCard,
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
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroPercent: {
    fontSize: 38,
    fontWeight: '800',
    marginVertical: 4,
  },
  heroSub: {
    fontSize: 13,
    textAlign: 'center',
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
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  roadmapNote: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 10,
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
