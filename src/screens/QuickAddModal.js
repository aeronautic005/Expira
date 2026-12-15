import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { AppModal } from '../components/AppModal';
import { useTheme } from '../theme/ThemeContext';
import { typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { lookupBarcodeProduct } from '../services/barcodeLookup';
import { getZoneImageSource } from '../assets/media';
import { pickProductPhoto, takeProductPhoto } from '../utils/photoPicker';
import {
  addDaysToDate,
  formatDisplayDate,
  formatRelativeExpiry,
  isValidDateString,
  QUICK_DATE_CHIPS,
} from '../utils/expiry';

const UNIT_PRESETS = ['pcs', 'bag', 'bottle', 'carton', 'pack', 'box', 'jar', 'kg'];
const ALERT_PRESETS = [3, 5, 7, 14];
const QUICK_STAPLES = [
  { name: 'Milk', zone: 'loc-fridge', days: 7, unit: 'carton' },
  { name: 'Eggs', zone: 'loc-fridge', days: 14, unit: 'pcs' },
  { name: 'Bread', zone: 'loc-pantry', days: 5, unit: 'pack' },
  { name: 'Yogurt', zone: 'loc-fridge', days: 10, unit: 'pcs' },
  { name: 'Coffee', zone: 'loc-pantry', days: 90, unit: 'bag' },
];

export function QuickAddModal({
  visible,
  defaultLocationId = null,
  initialProduct = null,
  onClose,
}) {
  const { colors } = useTheme();
  const { locations, addItem } = useInventory();
  const { settings } = useSettings();

  const expiryInputRef = useRef(null);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState('');
  const [showManualBarcode, setShowManualBarcode] = useState(false);
  const [category, setCategory] = useState('');
  const [imagePath, setImagePath] = useState(null);
  const [locationId, setLocationId] = useState(
    defaultLocationId || locations[0]?.id || 'loc-pantry'
  );
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('pcs');
  const [expiryDate, setExpiryDate] = useState(addDaysToDate(7));
  const [alertDays, setAlertDays] = useState(settings.defaultAlertDays || 7);
  const [unitPrice, setUnitPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [dateError, setDateError] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupBanner, setLookupBanner] = useState(null);

  useEffect(() => {
    if (visible) {
      resetForm();
      setLocationId(
        defaultLocationId || settings.defaultLocationId || locations[0]?.id || 'loc-pantry'
      );
      if (initialProduct) {
        setName(initialProduct.name || '');
        setBrand(initialProduct.brand || '');
        setBarcode(initialProduct.barcode || '');
        setCategory(initialProduct.category || '');
        setImagePath(initialProduct.image_path || null);
        if (initialProduct.default_shelf_life_days) {
          setExpiryDate(addDaysToDate(initialProduct.default_shelf_life_days));
        }
        setLookupBanner({
          type: 'success',
          text: `Restocking "${initialProduct.name}" — confirm the new expiry date below.`,
        });
      }
    }
  }, [visible, defaultLocationId, settings.defaultLocationId, initialProduct]);

  const effectiveLocationId =
    locations.find((l) => l.id === locationId)?.id || locations[0]?.id || 'loc-pantry';

  const resetForm = () => {
    setName('');
    setBrand('');
    setBarcode('');
    setShowManualBarcode(false);
    setCategory('');
    setImagePath(null);
    setQuantity(1);
    setUnit('pcs');
    setExpiryDate(addDaysToDate(7));
    setAlertDays(settings.defaultAlertDays || 7);
    setUnitPrice('');
    setDateError('');
    setLookupBanner(null);
  };

  const handleClose = () => {
    onClose();
  };

  const handleBarcodeLookup = async (codeToLookup) => {
    const clean = String(codeToLookup || barcode).trim();
    if (!clean) return;
    setBarcode(clean);
    setLookingUp(true);
    setLookupBanner(null);

    try {
      const result = await lookupBarcodeProduct(clean);
      if (result.found && result.product) {
        const p = result.product;
        if (p.name) setName(p.name);
        if (p.brand) setBrand(p.brand);
        if (p.category) setCategory(p.category);
        if (p.image_path) setImagePath(p.image_path);
        if (p.default_shelf_life_days) {
          setExpiryDate(addDaysToDate(p.default_shelf_life_days));
        }

        setLookupBanner({
          type: 'success',
          text:
            result.source === 'local_cache'
              ? 'Matched from offline cache — confirm expiry date below.'
              : 'Auto-filled from Open Food Facts — confirm expiry date below.',
        });

        setTimeout(() => {
          expiryInputRef.current?.focus?.();
        }, 200);
      } else {
        setShowManualBarcode(true);
        setLookupBanner({
          type: 'info',
          text:
            result.source === 'offline'
              ? 'Offline right now — enter details once and Expira will cache it.'
              : 'Barcode not in catalog — enter details once to remember it.',
        });
      }
    } finally {
      setLookingUp(false);
    }
  };

  const handlePickPhoto = async () => {
    const res = await pickProductPhoto();
    if (res.uri) setImagePath(res.uri);
  };

  const handleTakePhoto = async () => {
    const res = await takeProductPhoto();
    if (res.uri) setImagePath(res.uri);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    if (!isValidDateString(expiryDate.trim())) {
      setDateError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }
    setDateError('');
    setSaving(true);
    try {
      await addItem({
        name: name.trim(),
        brand: brand.trim(),
        barcode: barcode.trim() || null,
        category: category.trim() || null,
        image_path: imagePath,
        location_id: effectiveLocationId,
        quantity: Math.max(1, Number(quantity) || 1),
        unit: unit.trim() || 'pcs',
        expiry_date: expiryDate.trim(),
        alert_days_before: alertDays || settings.defaultAlertDays || 7,
        unit_price: parseFloat(unitPrice) || 0,
      });
      resetForm();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const webInputReset = Platform.OS === 'web' ? { outlineStyle: 'none' } : null;

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      zIndex={100}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleWrap}>
            <View style={[styles.dragHandle, { backgroundColor: colors.borderStrong }]} />
          </View>

          {/* Editorial Sheet Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 2 }]}>
                New Inventory Batch
              </Text>
              <Text style={[typeScale.heroTitle, { color: colors.text }]}>
                Add to pantry
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollInner}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 1. Quick Capture Strip: Photo Tile + Barcode Scanner CTA */}
            <View
              style={[
                styles.captureCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={handlePickPhoto}
                style={[
                  styles.photoTile,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.borderStrong,
                  },
                ]}
                accessibilityLabel="Upload product photo"
              >
                {imagePath ? (
                  <Image source={{ uri: imagePath }} style={styles.photoPreview} />
                ) : (
                  <View style={styles.photoEmpty}>
                    <Ionicons name="camera-outline" size={20} color={colors.primary} />
                    <Text style={[styles.photoTinyLabel, { color: colors.textSecondary }]}>
                      Photo
                    </Text>
                  </View>
                )}
              </Pressable>

              <View style={styles.captureRight}>
                <Pressable
                  onPress={() => setScannerOpen(true)}
                  style={({ pressed }) => [
                    styles.scanPrimaryBtn,
                    { backgroundColor: colors.primary },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Ionicons name="barcode-outline" size={16} color={colors.textOnPrimary} />
                  <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
                    Scan Barcode
                  </Text>
                </Pressable>

                <View style={styles.captureSecondaryRow}>
                  <Pressable
                    onPress={() => setShowManualBarcode((v) => !v)}
                    style={({ pressed }) => [
                      styles.secondaryBtnFull,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Ionicons name="keypad-outline" size={13} color={colors.textSecondary} />
                    <Text
                      style={[styles.secondaryPillText, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {showManualBarcode
                        ? 'Hide Barcode Field'
                        : barcode
                        ? `Code: ${barcode}`
                        : 'Enter Barcode Manually'}
                    </Text>
                  </Pressable>

                  {Platform.OS !== 'web' && (
                    <Pressable
                      onPress={handleTakePhoto}
                      style={[
                        styles.secondaryIconBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityLabel="Take photo"
                    >
                      <Ionicons name="camera-outline" size={15} color={colors.primary} />
                    </Pressable>
                  )}

                  {imagePath && (
                    <Pressable
                      onPress={() => setImagePath(null)}
                      style={[
                        styles.secondaryIconBtn,
                        {
                          backgroundColor: colors.statusExpiredBg,
                          borderColor: colors.statusExpiredBorder,
                        },
                      ]}
                      accessibilityLabel="Remove photo"
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.statusExpired} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>

            {/* Optional Manual Barcode Lookup Row */}
            {showManualBarcode && (
              <View style={styles.barcodeRow}>
                <TextInput
                  value={barcode}
                  onChangeText={setBarcode}
                  placeholder="Enter EAN / UPC barcode..."
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.inlineInput,
                    {
                      flex: 1,
                      color: colors.text,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.borderStrong,
                    },
                    webInputReset,
                  ]}
                />
                <Pressable
                  onPress={() => handleBarcodeLookup(barcode)}
                  disabled={!barcode.trim() || lookingUp}
                  style={[
                    styles.lookupBtn,
                    { backgroundColor: barcode.trim() ? colors.primary : colors.border },
                  ]}
                >
                  <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
                    Look Up
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Lookup Status Banner */}
            {lookingUp && (
              <View
                style={[
                  styles.statusBanner,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                  Looking up barcode...
                </Text>
              </View>
            )}

            {lookupBanner && !lookingUp && (
              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor:
                      lookupBanner.type === 'success'
                        ? colors.statusValidBg
                        : colors.surface,
                    borderColor:
                      lookupBanner.type === 'success'
                        ? colors.statusValidBorder
                        : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={
                    lookupBanner.type === 'success'
                      ? 'checkmark-circle'
                      : 'information-circle-outline'
                  }
                  size={16}
                  color={
                    lookupBanner.type === 'success' ? colors.statusValid : colors.primary
                  }
                />
                <Text style={[typeScale.meta, { color: colors.text, flex: 1 }]}>
                  {lookupBanner.text}
                </Text>
              </View>
            )}

            {/* 2. Grouped Product Details Card */}
            <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
              Product Details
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
                  placeholder="e.g., Almond Milk, Rolled Oats"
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
            </View>

            {/* Quick-Fill Common Staples (shown only when Name is blank) */}
            {!name.trim() && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stapleScroll}
              >
                {QUICK_STAPLES.map((s) => (
                  <Pressable
                    key={s.name}
                    onPress={() => {
                      setName(s.name);
                      setLocationId(s.zone);
                      setExpiryDate(addDaysToDate(s.days));
                      setUnit(s.unit);
                    }}
                    style={[
                      styles.stapleChip,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Ionicons name="add" size={12} color={colors.primary} />
                    <Text style={[styles.stapleText, { color: colors.textSecondary }]}>
                      {s.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {/* 3. Visual Storage Zone Selector */}
            <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
              Storage Zone
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.zoneScroll}
            >
              {locations.map((loc) => {
                const selected = effectiveLocationId === loc.id;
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

            {/* 4. Expiration Date Card */}
            <View style={styles.expiryHeaderRow}>
              <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                Expiration Date *
              </Text>
              {isValidDateString(expiryDate) && (
                <Text style={[styles.expiryPreviewPill, { color: colors.primary }]}>
                  {formatDisplayDate(expiryDate, settings.dateFormat)} ·{' '}
                  {formatRelativeExpiry(expiryDate)}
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
                contentContainerStyle={styles.dateChipScroll}
              >
                {QUICK_DATE_CHIPS.map((chip) => {
                  const targetDate = addDaysToDate(chip.days);
                  const active = expiryDate === targetDate;
                  return (
                    <Pressable
                      key={chip.label}
                      onPress={() => {
                        setExpiryDate(targetDate);
                        if (dateError) setDateError('');
                      }}
                      style={[
                        styles.dateChip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceElevated,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateChipText,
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
                ref={expiryInputRef}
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

              {/* Compact Alert Before Expiry Selector */}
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

            {/* 5. Stock & Optional Value Card */}
            <Text style={[typeScale.eyebrow, styles.sectionEyebrow, { color: colors.textSecondary }]}>
              Quantity &amp; Value
            </Text>
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {/* Inline Stepper + Unit Price */}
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
                    placeholder="0.00 (optional)"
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

              {/* One-Tap Unit Chips */}
              <Text
                style={[styles.miniLabel, { color: colors.textSecondary, marginTop: 12 }]}
              >
                Unit
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.unitChipRow}
              >
                {UNIT_PRESETS.map((u) => {
                  const active = unit === u;
                  return (
                    <Pressable
                      key={u}
                      onPress={() => setUnit(u)}
                      style={[
                        styles.unitChip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceElevated,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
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
          </ScrollView>

          {/* Pinned Footer Save CTA */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Pressable
              onPress={handleSave}
              disabled={!name.trim() || saving}
              style={({ pressed }) => [
                styles.saveBtn,
                {
                  backgroundColor: name.trim() ? colors.primary : colors.surfaceAccent,
                  borderColor: name.trim() ? colors.primary : colors.border,
                },
                pressed && name.trim() && { opacity: 0.9 },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={16}
                color={name.trim() ? colors.textOnPrimary : colors.textMuted}
              />
              <Text
                style={[
                  typeScale.pillLabel,
                  { color: name.trim() ? colors.textOnPrimary : colors.textMuted },
                ]}
              >
                {saving ? 'Saving...' : 'Save to Inventory'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(code) => handleBarcodeLookup(code)}
      />
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 10,
    overflow: 'hidden',
  },
  dragHandleWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    opacity: 0.7,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollInner: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  captureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  photoTile: {
    width: 72,
    height: 72,
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    alignItems: 'center',
    gap: 3,
  },
  photoTinyLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  captureRight: {
    flex: 1,
    height: 72,
    justifyContent: 'space-between',
  },
  scanPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 34,
    borderRadius: 10,
  },
  captureSecondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryBtnFull: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  stapleScroll: {
    gap: 7,
    paddingBottom: 6,
    marginBottom: 4,
  },
  stapleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  stapleText: {
    fontSize: 11.5,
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
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  inlineInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  lookupBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionEyebrow: {
    marginTop: 8,
    marginBottom: 8,
  },
  groupedCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 10,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  fieldLabel: {
    width: 58,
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
    paddingBottom: 6,
    marginBottom: 6,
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
    marginTop: 8,
    marginBottom: 8,
  },
  expiryPreviewPill: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  dateChipScroll: {
    gap: 7,
    marginBottom: 10,
  },
  dateChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  dateChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 11.5,
    marginTop: 6,
    fontWeight: '600',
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
  unitChipRow: {
    gap: 7,
  },
  unitChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  unitChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    borderTopWidth: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
});
