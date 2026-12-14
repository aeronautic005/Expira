import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT } from '../theme/typography';

/**
 * Editorial SVG Donut Chart for Consumed vs. Discarded ratio.
 * Supports `compact` mode (just the ring + centered Serif %, ideal beside a financial ledger).
 */
export function DonutChart({
  consumed = 0,
  discarded = 0,
  size = 118,
  strokeWidth = 12,
  compact = false,
}) {
  const { colors } = useTheme();
  const total = consumed + discarded;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const consumedRatio = total > 0 ? consumed / total : 0;
  const discardedRatio = total > 0 ? discarded / total : 0;
  const consumedLength = circumference * consumedRatio;
  const discardedLength = circumference * discardedRatio;
  const pct = total > 0 ? Math.round(consumedRatio * 100) : 0;

  const ring = (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.borderStrong}
            strokeOpacity={0.45}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {total > 0 && (
            <>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.statusExpired}
                strokeWidth={strokeWidth}
                strokeDasharray={`${discardedLength} ${circumference}`}
                strokeDashoffset={-consumedLength}
                strokeLinecap="butt"
                fill="none"
              />
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.statusValid}
                strokeWidth={strokeWidth}
                strokeDasharray={`${consumedLength} ${circumference}`}
                strokeDashoffset={0}
                strokeLinecap="butt"
                fill="none"
              />
            </>
          )}
        </G>
      </Svg>

      <View style={styles.donutCenter}>
        <Text
          style={[
            styles.donutPct,
            { color: colors.text, fontFamily: SERIF_FONT },
          ]}
        >
          {total > 0 ? `${pct}%` : '—'}
        </Text>
        <Text style={[styles.donutSub, { color: colors.textSecondary }]}>
          SAVED
        </Text>
      </View>
    </View>
  );

  if (compact) return ring;

  return (
    <View style={styles.donutWrap}>
      {ring}
      <View style={styles.legend}>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: colors.statusValid }]} />
          <Text style={[styles.legendLabel, { color: colors.text }]}>Consumed</Text>
          <Text style={[styles.legendCount, { color: colors.textSecondary }]}>
            {consumed}
          </Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: colors.statusExpired }]} />
          <Text style={[styles.legendLabel, { color: colors.text }]}>Discarded</Text>
          <Text style={[styles.legendCount, { color: colors.textSecondary }]}>
            {discarded}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * 6-Month Grouped Bar Chart with subtle hairline guides & value labels.
 */
export function MonthlyTrendChart({ logs = [] }) {
  const { colors } = useTheme();

  const now = new Date();
  const months = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: monthNames[d.getMonth()],
      consumed: 0,
      discarded: 0,
    });
  }

  const byKey = {};
  months.forEach((m) => {
    byKey[m.key] = m;
  });

  for (const log of logs) {
    if (!log.logged_at) continue;
    const key = String(log.logged_at).slice(0, 7);
    const bucket = byKey[key];
    if (!bucket) continue;
    if (log.action === 'CONSUMED') bucket.consumed += Number(log.quantity) || 1;
    else bucket.discarded += Number(log.quantity) || 1;
  }

  const maxVal = Math.max(
    1,
    ...months.map((m) => Math.max(m.consumed, m.discarded))
  );

  const chartWidth = 300;
  const chartHeight = 132;
  const topPad = 18;
  const plotHeight = 84;
  const baselineY = topPad + plotHeight;
  const groupWidth = chartWidth / months.length;
  const barWidth = 11;

  return (
    <View style={styles.barWrap}>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {/* Subtle horizontal guide lines */}
        <Line
          x1={0}
          y1={topPad}
          x2={chartWidth}
          y2={topPad}
          stroke={colors.border}
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <Line
          x1={0}
          y1={topPad + plotHeight / 2}
          x2={chartWidth}
          y2={topPad + plotHeight / 2}
          stroke={colors.border}
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <Line
          x1={0}
          y1={baselineY}
          x2={chartWidth}
          y2={baselineY}
          stroke={colors.borderStrong}
          strokeWidth={1}
        />

        {months.map((m, idx) => {
          const centerX = idx * groupWidth + groupWidth / 2;
          const consumedH = m.consumed > 0 ? Math.max(8, (m.consumed / maxVal) * plotHeight) : 4;
          const discardedH = m.discarded > 0 ? Math.max(8, (m.discarded / maxVal) * plotHeight) : 4;

          return (
            <G key={m.key}>
              {m.consumed > 0 && (
                <SvgText
                  x={centerX - barWidth / 2 - 2}
                  y={baselineY - consumedH - 4}
                  fontSize={9}
                  fontWeight="700"
                  fill={colors.statusValid}
                  textAnchor="middle"
                >
                  {m.consumed}
                </SvgText>
              )}
              <Rect
                x={centerX - barWidth - 2}
                y={baselineY - consumedH}
                width={barWidth}
                height={consumedH}
                rx={4}
                fill={m.consumed > 0 ? colors.statusValid : colors.borderStrong}
                opacity={m.consumed > 0 ? 1 : 0.35}
              />

              {m.discarded > 0 && (
                <SvgText
                  x={centerX + barWidth / 2 + 2}
                  y={baselineY - discardedH - 4}
                  fontSize={9}
                  fontWeight="700"
                  fill={colors.statusExpired}
                  textAnchor="middle"
                >
                  {m.discarded}
                </SvgText>
              )}
              <Rect
                x={centerX + 2}
                y={baselineY - discardedH}
                width={barWidth}
                height={discardedH}
                rx={4}
                fill={m.discarded > 0 ? colors.statusExpired : colors.borderStrong}
                opacity={m.discarded > 0 ? 1 : 0.35}
              />

              <SvgText
                x={centerX}
                y={chartHeight - 6}
                fontSize={10.5}
                fontWeight="600"
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {m.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  donutWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 16,
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutPct: {
    fontSize: 22,
    fontWeight: '400',
  },
  donutSub: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 1,
  },
  legend: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  legendCount: {
    fontSize: 14,
    fontWeight: '800',
  },
  barWrap: {
    marginTop: 4,
  },
});
