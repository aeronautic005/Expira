import React, { useState } from 'react';
import {
  Image,
  Platform,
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
import { WaveDivider } from '../components/WaveDivider';
import { StatusBadge } from '../components/StatusBadge';
import { pickProductPhoto, takeProductPhoto } from '../utils/photoPicker';
import {
  addDaysToDate,
  formatDisplayDate,
  formatRelativeExpiry,
  getExpiryStatus,
  isValidDateString,
  QUICK_DATE_CHIPS,
} from '../utils/expiry';

export function ProductDetailScreen({ item, onBack }) {
  const { colors } = useTheme();
  const { locations, updateItem, resolveItem, deleteItem } = useInventory();
  const { settings } = useSettings();

  const [name, setName] = useState(item.product?.name || '');
  const [brand, setBrand] = useState(item.product?.brand || '');
  const [barcode, setBarcode] = useState(item.product?.barcode || '');
  const [imagePath, setImagePath] = useState(item.product?.image_path || null);
  const [locationId, setLocationId] = useState(item.location_id);
  const [quantity, setQuantity] = useState(String(item.quantity || 1));
  const [unit, setUnit] = useState(item.unit || 'pcs');
  const [expiryDate, setExpiryDate] = useState(item.expiry_date || '');
  const [alertDays, setAlertDays] = useState(String(item.alert_days_before ?? 7));
  const [unitPrice, setUnitPrice] = useState(
    item.unit_price ? String(item.unit_price) : ''
  );
  const [saving, setSaving] = useState(false);
  const [dateError, setDateError] = useState('');

  const liveStatus = getExpiryStatus(expiryDate, parseInt(alertDays, 10) || 7);

  const handleSave = async () => {
    if (!name.trim()) return;
    if (!isValidDateString(expiryDate.trim())) {
      setDateError('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }
    setDateError('');
    setSaving(true);
    try {
      await updateItem({
        itemId: item.id,
        productId: item.product_id,
        name: name.trim(),
        brand: brand.trim(),
        barcode: barcode.trim() || null,
        image_path: imagePath,
        location_id: locationId,
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        unit: unit.trim() || 'pcs',
        expiry_date: expiryDate.trim(),
        alert_days_before: Math.max(0, parseInt(alertDays, 10) || 7),
        unit_price: parseFloat(unitPrice) || 0,
      });
      onBack();
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (action) => {
    await resolveItem(
      {
        ...item,
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        unit_price: parseFloat(unitPrice) || 0,
      },
      action
    );
    onBack();
  };

  const handleDelete = async () => {
    await deleteItem(item.id);
    onBack();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={[
            styles.backBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            Product Details
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Edit batch, move zone, or log outcome
          </Text>
        </View>

        <StatusBadge
          status={liveStatus}
          label={formatRelativeExpiry(expiryDate)}
          compact
        />
      </View>

      <WaveDivider />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Image + Photo Controls */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {imagePath ? (
            <Image source={{ uri: imagePath }} style={styles.heroImage} />
          ) : (
            <View
              style={[
                styles.heroPlaceholder,
                { backgroundColor: colors.surfaceAccent },
              ]}
            >
              <Ionicons name="cube-outline" size={34} color={colors.primary} />
            </View>
          )}

          <View style={styles.heroRight}>
            <Text style={[styles.heroTitle, { color: colors.text }]} numberOfLines={2}>
              {name || 'Unnamed Product'}
            </Text>
            <Text style={[styles.heroMeta, { color: colors.textSecondary }]}>
              {barcode ? `Barcode: ${barcode}` : 'No barcode linked'}
            </Text>
            <View style={styles.photoBtnRow}>
              <Pressable
                onPress={async () => {
                  const res = await pickProductPhoto();
                  if (res.uri) setImagePath(res.uri);
                }}
                style={[
                  styles.smallChip,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="images-outline" size={14} color={colors.primary} />
                <Text style={[styles.smallChipText, { color: colors.primary }]}>
                  Photo
                </Text>
              </Pressable>

              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={async () => {
                    const res = await takeProductPhoto();
                    if (res.uri) setImagePath(res.uri);
                  }}
                  style={[
                    styles.smallChip,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="camera-outline" size={14} color={colors.primary} />
                  <Text style={[styles.smallChipText, { color: colors.primary }]}>
                    Camera
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* Quick Action Buttons: Mark Consumed / Mark Discarded */}
        <View style={styles.quickActionRow}>
          <Pressable
            onPress={() => handleResolve('CONSUMED')}
            style={[
              styles.quickActionBtn,
              {
                backgroundColor: colors.statusValidBg,
                borderColor: colors.statusValidBorder,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={18} color={colors.statusValid} />
            <Text style={[styles.quickActionText, { color: colors.statusValid }]}>
              Mark Consumed
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleResolve('DISCARDED')}
            style={[
              styles.quickActionBtn,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
            ]}
          >
            <Ionicons name="trash" size={18} color={colors.statusExpired} />
            <Text style={[styles.quickActionText, { color: colors.statusExpired }]}>
              Mark Discarded
            </Text>
          </Pressable>
        </View>

        {/* Editable Fields */}
        <Text style={[styles.label, { color: colors.textSecondary }]}>Product Name *</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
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
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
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
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>

        {/* Move Between Storage Zones */}
        <Text style={[styles.label, { color: colors.textSecondary }]}>Storage Zone</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {locations.map((loc) => {
            const selected = locationId === loc.id;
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

        {/* Expiry Date + Quick Chips */}
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 0 }]}>
            Expiry Date (YYYY-MM-DD)
          </Text>
          <Text style={[styles.previewDate, { color: colors.primary }]}>
            {formatDisplayDate(expiryDate, settings.dateFormat)}
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {QUICK_DATE_CHIPS.map((chip) => {
            const target = addDaysToDate(chip.days);
            const active = expiryDate === target;
            return (
              <Pressable
                key={chip.label}
                onPress={() => setExpiryDate(target)}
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
          onChangeText={(val) => {
            setExpiryDate(val);
            if (dateError) setDateError('');
          }}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surfaceElevated,
              borderColor: dateError ? colors.statusExpired : colors.border,
            },
          ]}
        />
        {Boolean(dateError) && (
          <Text style={{ color: colors.statusExpired, fontSize: 12, marginTop: -8, marginBottom: 10 }}>
            {dateError}
          </Text>
        )}

        {/* Quantity, Unit, Alert Threshold, Price */}
        <View style={styles.row}>
          <View style={{ flex: 0.8 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Qty</Text>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Unit</Text>
            <TextInput
              value={unit}
              onChangeText={setUnit}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Alert Days Before
            </Text>
            <TextInput
              value={alertDays}
              onChangeText={setAlertDays}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Unit Price ({settings.currencySymbol})
            </Text>
            <TextInput
              value={unitPrice}
              onChangeText={setUnitPrice}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>

        {/* Save & Delete */}
        <Pressable
          onPress={handleSave}
          disabled={!name.trim() || saving}
          style={[
            styles.saveBtn,
            { backgroundColor: name.trim() ? colors.primary : colors.border },
          ]}
        >
          <Text style={[styles.saveBtnText, { color: colors.textOnPrimary }]}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>

        <Pressable onPress={handleDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color={colors.statusExpired} />
          <Text style={[styles.deleteText, { color: colors.statusExpired }]}>
            Remove Batch Without Logging
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 110,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  heroImage: {
    width: 74,
    height: 74,
    borderRadius: 16,
  },
  heroPlaceholder: {
    width: 74,
    height: 74,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRight: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  heroMeta: {
    fontSize: 12,
    marginTop: 3,
    marginBottom: 8,
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smallChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  smallChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '700',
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
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 4,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
