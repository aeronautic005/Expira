import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { EXPIRY_STATUS } from '../utils/expiry';

export function StatusBadge({ status, label, compact = false }) {
  const { colors } = useTheme();

  let fg = colors.statusValid;
  let bg = colors.statusValidBg;
  let border = colors.statusValidBorder;
  let defaultLabel = 'Valid';

  if (status === EXPIRY_STATUS.EXPIRED) {
    fg = colors.statusExpired;
    bg = colors.statusExpiredBg;
    border = colors.statusExpiredBorder;
    defaultLabel = 'Expired';
  } else if (status === EXPIRY_STATUS.EXPIRING_SOON) {
    fg = colors.statusSoon;
    bg = colors.statusSoonBg;
    border = colors.statusSoonBorder;
    defaultLabel = 'Expiring Soon';
  }

  return (
    <View
      style={[
        styles.pill,
        compact && styles.pillCompact,
        { backgroundColor: bg, borderColor: border },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text style={[styles.text, compact && styles.textCompact, { color: fg }]}>
        {label || defaultLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    gap: 5,
    alignSelf: 'flex-start',
  },
  pillCompact: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
  textCompact: {
    fontSize: 11,
  },
});
