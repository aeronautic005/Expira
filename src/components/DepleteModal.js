import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal } from './AppModal';
import { useTheme } from '../theme/ThemeContext';

/**
 * Single-tap prompt when an item reaches 0 quantity or is removed:
 * Logs as CONSUMED or DISCARDED for the waste & savings reports.
 */
export function DepleteModal({ item, onClose, onConfirm }) {
  const { colors } = useTheme();
  if (!item) return null;

  return (
    <AppModal visible={Boolean(item)} transparent animationType="fade" onRequestClose={onClose} zIndex={110}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>
            How did you finish this?
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {item.product?.name} ({item.quantity} {item.unit})
          </Text>

          <Pressable
            onPress={() => onConfirm(item, 'CONSUMED')}
            style={[
              styles.choiceBtn,
              {
                backgroundColor: colors.statusValidBg,
                borderColor: colors.statusValidBorder,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={22} color={colors.statusValid} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.choiceTitle, { color: colors.statusValid }]}>
                Consumed
              </Text>
              <Text style={[styles.choiceDesc, { color: colors.textSecondary }]}>
                Used in time — counts toward money saved
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => onConfirm(item, 'DISCARDED')}
            style={[
              styles.choiceBtn,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
            ]}
          >
            <Ionicons name="trash" size={22} color={colors.statusExpired} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.choiceTitle, { color: colors.statusExpired }]}>
                Discarded
              </Text>
              <Text style={[styles.choiceDesc, { color: colors.textSecondary }]}>
                Expired or spoiled — tracked in waste report
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: colors.textMuted }]}>Keep in inventory</Text>
          </Pressable>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  choiceTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  choiceDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 2,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
