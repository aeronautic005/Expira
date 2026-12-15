import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { SERIF_FONT, typeScale } from '../theme/typography';

/**
 * Creative 180° Architectural Semi-Circle Efficiency Gauge with delicate rim ticks
 * designed for the Deep Forest-Olive Hero Impact Card.
 */
export function ImpactGauge({
  consumed = 0,
  discarded = 0,
  width = 216,
  trackColor = 'rgba(236, 227, 213, 0.16)',
  savedColor = '#A8BE92',
  wastedColor = '#D97B6C',
  inkColor = '#EFE9DF',
  subInkColor = 'rgba(239, 233, 223, 0.68)',
}) {
  const total = consumed + discarded;
  const savedRatio = total > 0 ? consumed / total : 0;
  const wastedRatio = total > 0 ? discarded / total : 0;
  const pct = total > 0 ? Math.round(savedRatio * 100) : null;

  const height = 122;
  const cx = width / 2;
  const cy = 104;
  const radius = 82;
  const strokeWidth = 11;
  const semiCircumference = Math.PI * radius;

  const savedLen = semiCircumference * savedRatio;
  const wastedLen = semiCircumference * wastedRatio;

  // Semi-circle path from left (180deg) to right (0deg) across the top
  const arcPath = `M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`;

  // 13 delicate architectural tick marks around the inner rim
  const ticks = Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI - (i / 12) * Math.PI;
    const rOuter = radius - 14;
    const rInner = i % 3 === 0 ? radius - 22 : radius - 19;
    return {
      x1: cx + rOuter * Math.cos(angle),
      y1: cy - rOuter * Math.sin(angle),
      x2: cx + rInner * Math.cos(angle),
      y2: cy - rInner * Math.sin(angle),
      major: i % 3 === 0,
    };
  });

  const statusTag =
    total === 0
      ? 'READY TO TRACK'
      : pct >= 80
      ? 'MINDFUL KEEPER'
      : pct >= 50
      ? 'STEADY PROGRESS'
      : 'RESCUE FOCUS';

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width, height, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {/* Architectural Inner Ticks */}
          {ticks.map((t, idx) => (
            <Line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={inkColor}
              strokeOpacity={t.major ? 0.34 : 0.16}
              strokeWidth={t.major ? 1.4 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Background Semi-Circle Track */}
          <Path
            d={arcPath}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
          />

          {/* Wasted Segment (right side of arc) */}
          {total > 0 && wastedLen > 0 && (
            <Path
              d={arcPath}
              stroke={wastedColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${wastedLen} ${semiCircumference * 2}`}
              strokeDashoffset={-savedLen}
              strokeLinecap={savedLen === 0 ? 'round' : 'butt'}
              fill="none"
            />
          )}

          {/* Saved Segment (left side of arc) */}
          {total > 0 && savedLen > 0 && (
            <Path
              d={arcPath}
              stroke={savedColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${savedLen} ${semiCircumference * 2}`}
              strokeDashoffset={0}
              strokeLinecap="round"
              fill="none"
            />
          )}
        </Svg>

        {/* Centered Editorial Serif Readout */}
        <View style={styles.gaugeReadout}>
          <Text
            style={[
              styles.gaugePct,
              { color: inkColor, fontFamily: SERIF_FONT },
            ]}
          >
            {pct !== null ? `${pct}%` : '—'}
          </Text>
          <Text style={[styles.gaugeTag, { color: subInkColor }]}>
            {statusTag}
          </Text>
        </View>
      </View>
    </View>
  );
}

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
 * Clean, Interactive 6-Month Activity Chart:
 * - Smart Y-axis floor (min scale 4) so 1 unit doesn't look like a 100% spike
 * - Subtle numeric Y-axis labels & crisp dashed guidelines
 * - Interactive month selector pills at the bottom showing exact breakdown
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

  const [selectedKey, setSelectedKey] = useState(null); // null = show all 6 months at full clarity
  const activeMonth = selectedKey
    ? months.find((m) => m.key === selectedKey) || null
    : null;

  const total6mConsumed = months.reduce((acc, m) => acc + m.consumed, 0);
  const total6mDiscarded = months.reduce((acc, m) => acc + m.discarded, 0);

  const rawMax = Math.max(...months.map((m) => Math.max(m.consumed, m.discarded)));
  const yMax = Math.max(4, Math.ceil(rawMax / 2) * 2);
  const yMid = Math.round(yMax / 2);

  const chartWidth = 300;
  const leftPad = 24;
  const plotWidth = chartWidth - leftPad - 6;
  const topPad = 14;
  const plotHeight = 90;
  const baselineY = topPad + plotHeight;
  const chartHeight = baselineY + 8;
  const groupWidth = plotWidth / months.length;
  const barWidth = 10;

  return (
    <View>
      {/* 6-Month Overview OR Selected Month Summary Pill */}
      <View
        style={[
          styles.monthSummaryRow,
          { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[typeScale.zoneTitle, { color: colors.text }]}>
            {activeMonth ? activeMonth.label : 'All 6 Months'}
          </Text>
          {activeMonth && (
            <Pressable onPress={() => setSelectedKey(null)}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: colors.primary,
                  textDecorationLine: 'underline',
                }}
              >
                Show All
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.monthSummaryStats}>
          <Text style={[styles.monthStatText, { color: colors.statusValid }]}>
            {activeMonth ? activeMonth.consumed : total6mConsumed} used
          </Text>
          <Text style={[styles.monthStatDot, { color: colors.textMuted }]}>·</Text>
          <Text style={[styles.monthStatText, { color: colors.statusExpired }]}>
            {activeMonth ? activeMonth.discarded : total6mDiscarded} wasted
          </Text>
        </View>
      </View>

      {/* SVG Plot Area */}
      <View style={styles.barWrap}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {/* Y-Axis Labels & Horizontal Guides */}
          {[
            { y: topPad, label: String(yMax) },
            { y: topPad + plotHeight / 2, label: String(yMid) },
            { y: baselineY, label: '0' },
          ].map((g, i) => (
            <G key={i}>
              <SvgText
                x={leftPad - 7}
                y={g.y + 3}
                fontSize={9}
                fontWeight="600"
                fill={colors.textMuted}
                textAnchor="end"
              >
                {g.label}
              </SvgText>
              <Line
                x1={leftPad}
                y1={g.y}
                x2={chartWidth - 6}
                y2={g.y}
                stroke={i === 2 ? colors.borderStrong : colors.border}
                strokeDasharray={i === 2 ? undefined : '3 3'}
                strokeWidth={1}
              />
            </G>
          ))}

          {/* Bars per Month (All 100% by default; tap any month to focus it) */}
          {months.map((m, idx) => {
            const centerX = leftPad + idx * groupWidth + groupWidth / 2;
            const isFocused = !activeMonth || m.key === activeMonth.key;
            const barOpacity = isFocused ? 1 : 0.35;
            const consumedH = m.consumed > 0 ? Math.max(8, (m.consumed / yMax) * plotHeight) : 0;
            const discardedH = m.discarded > 0 ? Math.max(8, (m.discarded / yMax) * plotHeight) : 0;
            const both = consumedH > 0 && discardedH > 0;
            const consumedX = both ? centerX - barWidth - 1.5 : centerX - barWidth / 2;
            const discardedX = both ? centerX + 1.5 : centerX - barWidth / 2;

            return (
              <G key={m.key}>
                {consumedH > 0 && (
                  <>
                    {isFocused && (
                      <SvgText
                        x={consumedX + barWidth / 2}
                        y={baselineY - consumedH - 5}
                        fontSize={9.5}
                        fontWeight="700"
                        fill={colors.statusValid}
                        textAnchor="middle"
                      >
                        {m.consumed}
                      </SvgText>
                    )}
                    <Rect
                      x={consumedX}
                      y={baselineY - consumedH}
                      width={barWidth}
                      height={consumedH}
                      rx={4}
                      fill={colors.statusValid}
                      opacity={barOpacity}
                    />
                  </>
                )}

                {discardedH > 0 && (
                  <>
                    {isFocused && (
                      <SvgText
                        x={discardedX + barWidth / 2}
                        y={baselineY - discardedH - 5}
                        fontSize={9.5}
                        fontWeight="700"
                        fill={colors.statusExpired}
                        textAnchor="middle"
                      >
                        {m.discarded}
                      </SvgText>
                    )}
                    <Rect
                      x={discardedX}
                      y={baselineY - discardedH}
                      width={barWidth}
                      height={discardedH}
                      rx={4}
                      fill={colors.statusExpired}
                      opacity={barOpacity}
                    />
                  </>
                )}
              </G>
            );
          })}
        </Svg>
      </View>

      {/* Interactive Month Selector Row (tap a month to focus, tap again to show all 6 months) */}
      <View style={[styles.monthLabelsRow, { paddingLeft: 24, paddingRight: 6 }]}>
        {months.map((m) => {
          const isSelected = activeMonth?.key === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() =>
                setSelectedKey((prev) => (prev === m.key ? null : m.key))
              }
              style={[
                styles.monthBtn,
                isSelected && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.monthBtnText,
                  { color: isSelected ? colors.textOnPrimary : colors.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gaugeReadout: {
    position: 'absolute',
    bottom: 6,
    alignItems: 'center',
  },
  gaugePct: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '400',
  },
  gaugeTag: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginTop: 2,
  },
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
    marginTop: 6,
  },
  monthSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  monthSummaryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthStatText: {
    fontSize: 12,
    fontWeight: '700',
  },
  monthStatDot: {
    fontSize: 12,
  },
  monthLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  monthBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: 999,
    marginHorizontal: 2,
  },
  monthBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
