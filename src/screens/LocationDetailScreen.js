import React, { useMemo, useState } from 'react';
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
import { BrandHeader } from '../components/BrandHeader';
import { BotanicalWatermark } from '../components/BotanicalWatermark';
import { StatusBadge } from '../components/StatusBadge';
import { DepleteModal } from '../components/DepleteModal';
import { getItemImageSource } from '../assets/media';
import { EXPIRY_STATUS, formatDisplayDate, formatRelativeExpiry } from '../utils/expiry';

const SERIF = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, Times New Roman, serif',
});

const FILTERS = [
  { key: 'ALL', label: 'ALL' },
  { key: EXPIRY_STATUS.EXPIRED, label: 'EXPIRED' },
  { key: EXPIRY_STATUS.EXPIRING_SOON, label: 'SOON' },
  { key: EXPIRY_STATUS.VALID, label: 'FRESH' },
];

/**
 * MOYA-inspired Editorial Catalog View for a Storage Zone or the Expiring Watchlist.
 */
export function LocationDetailScreen({ location = null, onBack, onSelectItem }) {
  const { colors } = useTheme();
  const { items, adjustQuantity, resolveItem } = useInventory();
  const { settings } = useSettings();

  const [filter, setFilter] = useState(location ? 'ALL' : EXPIRY_STATUS.EXPIRING_SOON);
  const [search, setSearch] = useState('');
  const [depletingItem, setDepletingItem] = useState(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (location && item.location_id !== location.id) return false;
      if (filter !== 'ALL' && item.status !== filter) return false;
      if (q) {
        const name = item.product?.name?.toLowerCase() || '';
        const brand = item.product?.brand?.toLowerCase() || '';
        if (!name.includes(q) && !brand.includes(q)) return false;
      }
      return true;
    });
  }, [items, location, filter, search]);

  const handleStep = async (item, delta) => {
    const res = await adjustQuantity(item.id, delta);
    if (res?.depleted) {
      setDepletingItem(res.item || item);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader onBack={onBack} />

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Title + Botanical Watermark (matches MOYA Catalog screen) */}
        <View style={styles.editorialHeader}>
          <BotanicalWatermark
            color={colors.primary}
            opacity={0.14}
            size={108}
            style={styles.headerLeaf}
          />
          <Text style={[styles.title, { color: colors.text, fontFamily: SERIF }]}>
            {(location ? location.name : 'Expiring Watchlist').toUpperCase()}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {location
              ? 'Sorted by soonest expiry date so nothing goes unnoticed.'
              : 'Items approaching or past their expiry date across all zones.'}
          </Text>
        </View>

        {/* MOYA Pill Filters */}
        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : 'transparent',
                    borderColor: active ? colors.primary : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.textOnPrimary : colors.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Minimal Search Filter */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={15} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Filter items..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

        {/* Product Cards with Real Studio Photos + MOYA Checkout Stepper */}
        {filteredItems.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <BotanicalWatermark color={colors.primary} opacity={0.3} size={64} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: SERIF }]}>
              Shelf is calm &amp; clear.
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Tap + in the bottom bar to add items to{' '}
              {location ? location.name : 'your pantry'}.
            </Text>
          </View>
        ) : (
          filteredItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onSelectItem && onSelectItem(item)}
              style={({ pressed }) => [
                styles.itemCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.92 },
              ]}
            >
              <Image
                source={getItemImageSource(item)}
                style={styles.productPhoto}
                resizeMode="cover"
              />

              <View style={styles.cardBody}>
                <View style={styles.cardTopRow}>
                  <Text
                    style={[styles.itemName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {(item.product?.name || 'Item').toUpperCase()}
                  </Text>
                </View>

                <Text style={[styles.itemBrand, { color: colors.textSecondary }]} numberOfLines={1}>
                  {[
                    item.product?.brand,
                    !location && item.location?.name,
                    formatDisplayDate(item.expiry_date, settings.dateFormat),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>

                <View style={styles.cardBottomRow}>
                  <StatusBadge
                    status={item.status}
                    label={formatRelativeExpiry(item.expiry_date)}
                    compact
                  />

                  {/* MOYA Checkout-Style Inline Stepper */}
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
                      onPress={() => handleStep(item, -1)}
                      style={styles.stepBtn}
                      accessibilityLabel="Decrease quantity"
                    >
                      <Ionicons name="remove" size={14} color={colors.text} />
                    </Pressable>
                    <Text style={[styles.qtyText, { color: colors.text }]}>
                      {item.quantity}
                    </Text>
                    <Pressable
                      onPress={() => handleStep(item, 1)}
                      style={styles.stepBtn}
                      accessibilityLabel="Increase quantity"
                    >
                      <Ionicons name="add" size={14} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>

      <DepleteModal
        item={depletingItem}
        onClose={() => setDepletingItem(null)}
        onConfirm={async (item, action) => {
          setDepletingItem(null);
          await resolveItem(item, action);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 92,
  },
  editorialHeader: {
    marginBottom: 14,
    position: 'relative',
    paddingRight: 52,
  },
  headerLeaf: {
    position: 'absolute',
    right: -12,
    top: -16,
  },
  title: {
    fontSize: 18,
    letterSpacing: 1.8,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 11,
  },
  productPhoto: {
    width: 68,
    height: 68,
    borderRadius: 11,
  },
  cardBody: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    flex: 1,
  },
  itemBrand: {
    fontSize: 11,
    marginTop: 3,
    marginBottom: 8,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 2,
  },
  stepBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 6,
  },
  emptyState: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 16,
    marginTop: 8,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
});
