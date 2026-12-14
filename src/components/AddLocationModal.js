import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal } from './AppModal';
import { useTheme } from '../theme/ThemeContext';

const ICON_CHOICES = [
  'basket-outline',
  'snow-outline',
  'ice-cream-outline',
  'wine-outline',
  'medkit-outline',
  'cafe-outline',
  'leaf-outline',
  'storefront-outline',
  'cube-outline',
];

export function AddLocationModal({ visible, onClose, onSave }) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [iconName, setIconName] = useState('cube-outline');

  const handleSave = async () => {
    if (!name.trim()) return;
    await onSave({ name: name.trim(), icon_name: iconName });
    setName('');
    setIconName('cube-outline');
    onClose();
  };

  return (
    <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose} zIndex={110}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>New Storage Zone</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Create a custom shelf, cabinet, or stockroom.
          </Text>

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Medicine Cabinet, Café Bar"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
            autoFocus
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Choose Icon</Text>
          <View style={styles.iconGrid}>
            {ICON_CHOICES.map((icon) => {
              const selected = iconName === icon;
              return (
                <Pressable
                  key={icon}
                  onPress={() => setIconName(icon)}
                  style={[
                    styles.iconChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={icon}
                    size={20}
                    color={selected ? colors.textOnPrimary : colors.text}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              style={[styles.btn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.textSecondary }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={[
                styles.btn,
                {
                  backgroundColor: name.trim() ? colors.primary : colors.border,
                  borderColor: 'transparent',
                },
              ]}
            >
              <Text style={[styles.btnText, { color: colors.textOnPrimary }]}>Add Zone</Text>
            </Pressable>
          </View>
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
    fontSize: 19,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
