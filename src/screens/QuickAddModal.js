import React, { useRef, useState } from 'react';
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
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { lookupBarcodeProduct } from '../services/barcodeLookup';
import { pickProductPhoto, takeProductPhoto } from '../utils/photoPicker';
import { addDaysToDate, formatDisplayDate, isValidDateString, QUICK_DATE_CHIPS } from '../utils/expiry';

export function QuickAddModal({ visible, defaultLocationId = null, onClose }) {
  const { colors } = useTheme();
  const { locations, addItem } = useInventory();
  const { settings } = useSettings();

  const expiryInputRef = useRef(null);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('');
  const [imagePath, setImagePath] = useState(null);
  const [locationId, setLocationId] = useState(
    defaultLocationId || locations[0]?.id || 'loc-pantry'
  );
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [expiryDate, setExpiryDate] = useState(addDaysToDate(7));
  const [unitPrice, setUnitPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [dateError, setDateError] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupBanner, setLookupBanner] = useState(null);

  const effectiveLocationId =
    locations.find((l) => l.id === locationId)?.id || locations[0]?.id || 'loc-pantry';

  const resetForm = () => {
    setName('');
    setBrand('');
    setBarcode('');
    setCategory('');
    setImagePath(null);
    setQuantity('1');
    setUnit('pcs');
    setExpiryDate(addDaysToDate(7));
    setUnitPrice('');
    setLookupBanner(null);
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
              ? 'Instant match from your offline product cache! Set the expiry date below.'
              : 'Auto-filled from Open Food Facts! Confirm the expiry date below.',
        });

        // Focus expiry date field immediately after successful barcode auto-fill
        setTimeout(() => {
          expiryInputRef.current?.focus?.();
        }, 200);
      } else {
        setLookupBanner({
          type: 'info',
          text:
            result.source === 'offline'
              ? 'Offline right now — enter details manually and it will be cached for future scans.'
              : 'Barcode not found in catalog — enter details once and Expira will remember it!',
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
      setDateError('Please enter a valid date in YYYY-MM-DD format.');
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
    <AppModal visible={visible} transparent animationType="slide" onRequestClose={onClose} zIndex={100}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.dragHandleWrap}>
            <View style={[styles.dragHandle, { backgroundColor: colors.borderStrong }]} />
          </View>
          <View style={styles.sheetHeader}>
            <Text style={[styles.title, { color: colors.text }]}>Add Item</Text>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Scan Barcode Hero CTA */}
            <Pressable
              onPress={() => setScannerOpen(true)}
              style={({ pressed }) => [
                styles.scanBanner,
                { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
                pressed && { opacity: 0.88 },
              ]}
            >
              <View style={[styles.scanIconWrap, { backgroundColor: colors.primary }]}>
                <Ionicons name="barcode-outline" size={20} color={colors.textOnPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scanTitle, { color: colors.primary }]}>
                  Scan Product Barcode
                </Text>
                <Text style={[styles.scanSub, { color: colors.textSecondary }]}>
                  Auto-fills name, brand & photo via offline cache or Open Food Facts
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </Pressable>

            {/* Lookup Status Banner */}
            {lookingUp && (
              <View
                style={[
                  styles.statusBanner,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.statusText, { color: colors.textSecondary }]}>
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
                <Text style={[styles.statusText, { color: colors.text }]}>
                  {lookupBanner.text}
                </Text>
              </View>
            )}

            {/* Product Thumbnail & Manual Photo Upload */}
            <View style={styles.photoRow}>
              {imagePath ? (
                <Image source={{ uri: imagePath }} style={styles.thumbnail} />
              ) : (
                <View
                  style={[
                    styles.thumbnailPlaceholder,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="image-outline" size={22} color={colors.textMuted} />
                </View>
              )}

              <View style={styles.photoActions}>
                <Pressable
                  onPress={handlePickPhoto}
                  style={[
                    styles.photoBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="images-outline" size={15} color={colors.primary} />
                  <Text style={[styles.photoBtnText, { color: colors.primary }]}>
                    {imagePath ? 'Change Photo' : 'Upload Photo'}
                  </Text>
                </Pressable>

                {Platform.OS !== 'web' && (
                  <Pressable
                    onPress={handleTakePhoto}
                    style={[
                      styles.photoBtn,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Ionicons name="camera-outline" size={15} color={colors.primary} />
                    <Text style={[styles.photoBtnText, { color: colors.primary }]}>
                      Camera
                    </Text>
                  </Pressable>
                )}

                {imagePath && (
                  <Pressable
                    onPress={() => setImagePath(null)}
                    style={[
                      styles.photoBtn,
                      { backgroundColor: colors.statusExpiredBg, borderColor: colors.statusExpiredBorder },
                    ]}
                  >
                    <Ionicons name="trash-outline" size={15} color={colors.statusExpired} />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Barcode + Inline Lookup */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>Barcode</Text>
            <View style={styles.barcodeRow}>
              <TextInput
                value={barcode}
                onChangeText={setBarcode}
                placeholder="EAN / UPC (optional)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    marginBottom: 0,
                    color: colors.text,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              />
              <Pressable
                onPress={() => handleBarcodeLookup(barcode)}
                disabled={!barcode.trim() || lookingUp}
                style={[
                  styles.lookupBtn,
                  {
                    backgroundColor: barcode.trim() ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.lookupBtnText, { color: colors.textOnPrimary }]}>
                  Look Up
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
              Product Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Almond Milk, Eggs, Coffee Beans"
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
              ref={expiryInputRef}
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
                  placeholder="pcs, box"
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
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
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
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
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
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  scanIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  scanSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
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
  statusText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  thumbnailPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lookupBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 13,
  },
  lookupBtnText: {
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
});
