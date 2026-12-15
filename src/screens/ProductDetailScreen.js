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
import { typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getItemImageSource, getZoneImageSource } from '../assets/media';
import { pickProductPhoto, takeProductPhoto } from '../utils/photoPicker';
import {
  addDaysToDate,
  formatDisplayDate,
  formatRelativeExpiry,
  getExpiryStatus,
  isValidDateString,
  QUICK_DATE_CHIPS,
} from '../utils/expiry';

const UNIT_PRESETS = ['pcs', 'bag', 'bottle', 'carton', 'pack', 'box', 'jar', 'kg'];
const ALERT_PRESETS = [3, 5, 7, 14];

export function ProductDetailScreen({ item, onBack }) {
  const { colors } = useTheme();
  const { locations, updateItem, resolveItem, deleteItem } = useInventory();
  const { settings, formatMoney } = useSettings();

  const [name, setName] = useState(item.product?.name || '');
  const [brand, setBrand] = useState(item.product?.brand || '');
  const [barcode, setBarcode] = useState(item.product?.barcode || '');
  const [imagePath, setImagePath] = useState(item.product?.image_path || null);
  const [locationId, setLocationId] = useState(item.location_id);
  const [quantity, setQuantity] = useState(Math.max(1, Number(item.quantity) || 1));
  const [unit, setUnit] = useState(item.unit || 'pcs');
  const [expiryDate, setExpiryDate] = useState(item.expiry_date || '');
  const [alertDays, setAlertDays] = useState(Number(item.alert_days_before ?? 7));
  const [unitPrice, setUnitPrice] = useState(
    item.unit_price ? String(item.unit_price) : ''
  );
  const [saving, setSaving] = useState(false);
  const [dateError, setDateError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const webInputReset = Platform.OS === 'web' ? { outlineStyle: 'none' } : null;
  const liveStatus = getExpiryStatus(expiryDate, alertDays || 7);
  const activeLocation = locations.find((l) => l.id === locationId);
  const totalValue = (parseFloat(unitPrice) || 0) * Math.max(1, quantity);

  const handleSave = async () => {
    if (!name.trim()) return;
    if (!isValidDateString(expiryDate.trim())) {
      setDateError('Enter a valid date in YYYY-MM-DD format.');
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
        quantity: Math.max(1, Number(quantity) || 1),
        unit: unit.trim() || 'pcs',
        expiry_date: expiryDate.trim(),
        alert_days_before: Math.max(0, Number(alertDays) || 7),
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
        quantity: Math.max(1, Number(quantity) || 1),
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

  const handlePickPhoto = async () => {
    const res = await pickProductPhoto();
    if (res.uri) setImagePath(res.uri);
  };

  const handleTakePhoto = async () => {
    const res = await takeProductPhoto();
    if (res.uri) setImagePath(res.uri);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader onBack={onBack} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Editorial Hero Photo Showcase */}
        <View
          style={[
            styles.heroFrame,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Image
            source={imagePath ? { uri: imagePath } : getItemImageSource(item)}
            style={styles.heroPhoto}
            resizeMode="cover"
          />

          <View style={styles.heroBadgeTopLeft}>
            <StatusBadge
              status={liveStatus}
              label={formatRelativeExpiry(expiryDate)}
            />
          </View>

          <View style={styles.heroPhotoActions}>
            <Pressable
              onPress={handlePickPhoto}
              style={[
                styles.photoOverlayPill,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Ionicons name="images-outline" size={14} color={colors.text} />
              <Text style={[styles.photoOverlayText, { color: colors.text }]}>
                Change Photo
              </Text>
            </Pressable>

            {Platform.OS !== 'web' && (
              <Pressable
                onPress={handleTakePhoto}
                style={[
                  styles.photoOverlayPill,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="camera-outline" size={14} color={colors.text} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Product Title & Meta Header */}
        <View style={styles.titleBlock}>
          <View style={{ flex: 1 }}>
            <Text style={[typeScale.screenTitle, { color: colors.text }]}>
              {name.trim() || 'Unnamed Product'}
            </Text>
            <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 3 }]}>
              {[
                brand.trim(),
                activeLocation?.name,
                barcode.trim() ? `#${barcode.trim()}` : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Pantry inventory batch'}
            </Text>
          </View>

          {totalValue > 0 && (
            <View
              style={[
                styles.valueBadge,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.valueBadgeText, { color: colors.text }]}>
                {formatMoney(totalValue)}
              </Text>
            </View>
          )}
        </View>

        {/* 2. Quick Resolution Actions: Mark Consumed | Mark Discarded */}
        <View style={styles.quickActionRow}>
          <Pressable
            onPress={() => handleResolve('CONSUMED')}
            style={({ pressed }) => [
              styles.quickActionBtn,
              {
                backgroundColor: colors.statusValidBg,
                borderColor: colors.statusValidBorder,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="checkmark-circle" size={17} color={colors.statusValid} />
            <Text style={[styles.quickActionText, { color: colors.statusValid }]}>
              Mark Consumed
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleResolve('DISCARDED')}
            style={({ pressed }) => [
              styles.quickActionBtn,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="trash-outline" size={16} color={colors.statusExpired} />
            <Text style={[styles.quickActionText, { color: colors.statusExpired }]}>
              Mark Discarded
            </Text>
          </Pressable>
        </View>

        {/* 3. Grouped Product Info Card */}
        <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
          Product Info
        </Text>
        <View
          style={[
            styles.groupedCard,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Product name"
              placeholderTextColor={colors.textMuted}
              style={[styles.fieldInput, { color: colors.text }, webInputReset]}
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Brand
            </Text>
            <TextInput
              value={brand}
              onChangeText={setBrand}
              placeholder="Optional"
              placeholderTextColor={colors.textMuted}
              style={[styles.fieldInput, { color: colors.text }, webInputReset]}
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Barcode
            </Text>
            <TextInput
              value={barcode}
              onChangeText={setBarcode}
              placeholder="EAN / UPC (optional)"
              placeholderTextColor={colors.textMuted}
              style={[styles.fieldInput, { color: colors.text }, webInputReset]}
            />
          </View>
        </View>

        {/* 4. Visual Storage Zone Selector */}
        <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
          Storage Zone
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.zoneScroll}
        >
          {locations.map((loc) => {
            const selected = locationId === loc.id;
            const zoneImg = getZoneImageSource(loc);
            return (
              <Pressable
                key={loc.id}
                onPress={() => setLocationId(loc.id)}
                style={[
                  styles.zonePill,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                {zoneImg ? (
                  <Image source={zoneImg} style={styles.zoneMiniPhoto} />
                ) : (
                  <View
                    style={[
                      styles.zoneMiniIcon,
                      {
                        backgroundColor: selected
                          ? 'rgba(255,255,255,0.18)'
                          : colors.surfaceElevated,
                      },
                    ]}
                  >
                    <Ionicons
                      name={loc.icon_name || 'cube-outline'}
                      size={13}
                      color={selected ? colors.textOnPrimary : colors.primary}
                    />
                  </View>
                )}
                <Text
                  style={[
                    styles.zonePillText,
                    { color: selected ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {loc.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 5. Expiration & Alert Card */}
        <View style={styles.expiryHeaderRow}>
          <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
            Expiration &amp; Alert
          </Text>
          {isValidDateString(expiryDate) && (
            <Text style={[styles.expiryPreview, { color: colors.primary }]}>
              {formatDisplayDate(expiryDate, settings.dateFormat)}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {QUICK_DATE_CHIPS.map((chip) => {
              const target = addDaysToDate(chip.days);
              const active = expiryDate === target;
              return (
                <Pressable
                  key={chip.label}
                  onPress={() => {
                    setExpiryDate(target);
                    if (dateError) setDateError('');
                  }}
                  style={[
                    styles.pillChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceElevated,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillChipText,
                      { color: active ? colors.textOnPrimary : colors.text },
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
              styles.inlineInput,
              {
                color: colors.text,
                backgroundColor: colors.surfaceElevated,
                borderColor: dateError ? colors.statusExpired : colors.border,
              },
              webInputReset,
            ]}
          />
          {Boolean(dateError) && (
            <Text style={[styles.errorText, { color: colors.statusExpired }]}>
              {dateError}
            </Text>
          )}

          {/* Alert Lead Days */}
          <View style={styles.alertRow}>
            <Text style={[styles.miniLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
              Alert before expiry
            </Text>
            <View style={styles.alertChips}>
              {ALERT_PRESETS.map((d) => {
                const active = alertDays === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setAlertDays(d)}
                    style={[
                      styles.alertChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.alertChipText,
                        { color: active ? colors.textOnPrimary : colors.textSecondary },
                      ]}
                    >
                      {d}d
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* 6. Quantity & Value Card */}
        <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
          Quantity &amp; Value
        </Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.stockTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>
                Quantity
              </Text>
              <View
                style={[
                  styles.stepper,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={16} color={colors.text} />
                </Pressable>
                <Text style={[styles.qtyNumber, { color: colors.text }]}>
                  {quantity}
                </Text>
                <Pressable
                  onPress={() => setQuantity((q) => q + 1)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={16} color={colors.text} />
                </Pressable>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>
                Unit Price ({settings.currencySymbol})
              </Text>
              <TextInput
                value={unitPrice}
                onChangeText={setUnitPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.priceInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                  webInputReset,
                ]}
              />
            </View>
          </View>

          <Text style={[styles.miniLabel, { color: colors.textSecondary, marginTop: 12 }]}>
            Unit
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {UNIT_PRESETS.map((u) => {
              const active = unit === u;
              return (
                <Pressable
                  key={u}
                  onPress={() => setUnit(u)}
                  style={[
                    styles.pillChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceElevated,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillChipText,
                      { color: active ? colors.textOnPrimary : colors.textSecondary },
                    ]}
                  >
                    {u}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 7. Save Changes CTA + Safe Delete Batch */}
        <Pressable
          onPress={handleSave}
          disabled={!name.trim() || saving}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: name.trim() ? colors.primary : colors.border },
            pressed && name.trim() && { opacity: 0.9 },
          ]}
        >
          <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>

        {!confirmDelete ? (
          <Pressable
            onPress={() => setConfirmDelete(true)}
            style={styles.deleteBtn}
          >
            <Ionicons name="trash-outline" size={15} color={colors.statusExpired} />
            <Text style={[styles.deleteText, { color: colors.statusExpired }]}>
              Remove Batch Without Logging
            </Text>
          </Pressable>
        ) : (
          <View
            style={[
              styles.confirmBar,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
            ]}
          >
            <Text style={[typeScale.meta, { color: colors.statusExpired, flex: 1 }]}>
              Remove "{name.trim() || 'this item'}" permanently?
            </Text>
            <Pressable
              onPress={() => setConfirmDelete(false)}
              style={styles.confirmCancel}
            >
              <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleDelete}
              style={[styles.confirmGo, { backgroundColor: colors.statusExpired }]}
            >
              <Text style={styles.confirmGoText}>Remove</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  heroFrame: {
    height: 184,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
  },
  heroPhoto: {
    width: '100%',
    height: '100%',
  },
  heroBadgeTopLeft: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  heroPhotoActions: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  photoOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  photoOverlayText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  valueBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
  },
  valueBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionEyebrow: {
    marginBottom: 8,
    marginLeft: 2,
  },
  groupedCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  fieldLabel: {
    width: 62,
    fontSize: 12.5,
    fontWeight: '600',
  },
  fieldInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  hairline: {
    height: 1,
    marginLeft: 14,
  },
  zoneScroll: {
    gap: 8,
    paddingBottom: 4,
    marginBottom: 18,
  },
  zonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 5,
    paddingRight: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  zoneMiniPhoto: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  zoneMiniIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zonePillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  expiryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginHorizontal: 2,
  },
  expiryPreview: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    marginBottom: 18,
  },
  chipRow: {
    gap: 7,
    marginBottom: 10,
  },
  pillChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  inlineInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  errorText: {
    fontSize: 11.5,
    marginTop: 6,
    fontWeight: '600',
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  alertChips: {
    flexDirection: 'row',
    gap: 6,
  },
  alertChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  alertChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  stockTopRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    height: 40,
    paddingHorizontal: 4,
  },
  stepBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  priceInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13.5,
  },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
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
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmBar: {
    marginTop: 12,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confirmCancel: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  confirmCancelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  confirmGo: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  confirmGoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F5F0E6',
  },
});
