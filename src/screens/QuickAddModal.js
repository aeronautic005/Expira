import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { addDaysToDate, formatDisplayDate, QUICK_DATE_CHIPS } from '../utils/expiry';

export function QuickAddModal({ visible, defaultLocationId = null, onClose }) {
  const { colors } = useTheme();
  const { locations, addItem } = useInventory();
  const { settings } = useSettings();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState('');
  const [locationId, setLocationId] = useState(
    defaultLocationId || locations[0]?.id || 'loc-pantry'
  );
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [expiryDate, setExpiryDate] = useState(addDaysToDate(7));
  const [unitPrice, setUnitPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveLocationId =
    locations.find((l) => l.id === locationId)?.id || locations[0]?.id || 'loc-pantry';

  const resetForm = () => {
    setName('');
    setBrand('');
    setBarcode('');
    setQuantity('1');
    setUnit('pcs');
    setExpiryDate(addDaysToDate(7));
    setUnitPrice('');
  };

  const handleSave = async () => {
    if (!name.trim() || !expiryDate.trim()) return;
    setSaving(true);
    try {
      await addItem({
        name: name.trim(),
        brand: brand.trim(),
        barcode: barcode.trim() || null,
        location_id: effectiveLocationId,
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        unit: unit.trim() || 'pcs',
        expiry_date: expiryDate.trim(),
        alert_days_before: settings.defaultAlertDays,
        unit_price: parseFloat(unitPrice) || 0,
      });
      resetForm();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.sheetHeader}>
            <Text style={[styles.title, { color: colors.text }]}>Add Item</Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Barcode Scanner Teaser (wired to camera + Open Food Facts in Phase 2) */}
            <View
              style={[
                styles.scanBanner,
                { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
              ]}
            >
              <Ionicons name="barcode-outline" size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.scanTitle, { color: colors.primary }]}>
                  Barcode Auto-Fill (Phase 2)
                </Text>
                <Text style={[styles.scanSub, { color: colors.textSecondary }]}>
                  Camera scan + Open Food Facts lookup coming next. You can enter a barcode manually below.
                </Text>
              </View>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Product Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Almond Milk, Eggs, Coffee Beans"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Brand</Text>
                <TextInput
                  value={brand}
                  onChangeText={setBrand}
                  placeholder="Optional"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Barcode</Text>
                <TextInput
                  value={barcode}
                  onChangeText={setBarcode}
                  placeholder="EAN / UPC"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                />
              </View>
            </View>

            {/* Storage Zone Picker */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>Storage Zone</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {locations.map((loc) => {
                const selected = effectiveLocationId === loc.id;
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => setLocationId(loc.id)}
                    style={[
                      styles.zoneChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={loc.icon_name}
                      size={14}
                      color={selected ? colors.textOnPrimary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? colors.textOnPrimary : colors.text },
                      ]}
                    >
                      {loc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Quick-Select Expiry Chips */}
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 0 }]}>
                Expiry Date (YYYY-MM-DD) *
              </Text>
              <Text style={[styles.previewDate, { color: colors.primary }]}>
                {formatDisplayDate(expiryDate, settings.dateFormat)}
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {QUICK_DATE_CHIPS.map((chip) => {
                const targetDate = addDaysToDate(chip.days);
                const active = expiryDate === targetDate;
                return (
                  <Pressable
                    key={chip.label}
                    onPress={() => setExpiryDate(targetDate)}
                    style={[
                      styles.dateChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAccent,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.textOnPrimary : colors.primary },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <TextInput
              value={expiryDate}
              onChangeText={setExpiryDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            />

            {/* Quantity, Unit, Optional Price */}
            <View style={styles.row}>
              <View style={{ flex: 0.8 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Qty</Text>
                <TextInput
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Unit</Text>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="pcs, box"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Price ({settings.currencySymbol})
                </Text>
                <TextInput
                  value={unitPrice}
                  onChangeText={setUnitPrice}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                />
              </View>
            </View>

            <Pressable
              onPress={handleSave}
              disabled={!name.trim() || saving}
              style={[
                styles.saveBtn,
                { backgroundColor: name.trim() ? colors.primary : colors.border },
              ]}
            >
              <Text style={[styles.saveBtnText, { color: colors.textOnPrimary }]}>
                {saving ? 'Saving...' : 'Save to Inventory'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  scanTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  scanSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewDate: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chipScroll: {
    marginBottom: 12,
  },
  zoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  dateChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
