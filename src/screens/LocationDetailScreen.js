import React, { useMemo, useState } from 'react';
import {
  Image,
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
import { BotanicalWatermark } from '../components/BotanicalWatermark';
import { StatusBadge } from '../components/StatusBadge';
import { DepleteModal } from '../components/DepleteModal';
import { getItemImageSource } from '../assets/media';
import { EXPIRY_STATUS, formatDisplayDate, formatRelativeExpiry } from '../utils/expiry';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: EXPIRY_STATUS.EXPIRED, label: 'Expired' },
  { key: EXPIRY_STATUS.EXPIRING_SOON, label: 'Soon' },
  { key: EXPIRY_STATUS.VALID, label: 'Fresh' },
];

/**
 * MOYA-inspired Editorial Catalog View with clear 3-tier typography hierarchy.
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
        {/* Editorial Serif Screen Anchor */}
        <View style={styles.editorialHeader}>
          <BotanicalWatermark
            color={colors.primary}
            opacity={0.14}
            size={104}
            style={styles.headerLeaf}
          />
          <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
            {location ? 'Storage Zone' : 'Priority Watchlist'}
          </Text>
          <Text style={[typeScale.screenTitle, { color: colors.text }]}>
            {location ? location.name : 'Expiring Watchlist'}
          </Text>
          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 4 }]}>
            {location
              ? 'Sorted by soonest expiry date so nothing goes unnoticed.'
              : 'Items approaching or past their expiry date across all zones.'}
          </Text>
        </View>

        {/* Crisp Filter Pills */}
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
                    typeScale.pillLabel,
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

        {/* 3-Line Scannable Product Cards */}
        {filteredItems.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <BotanicalWatermark color={colors.primary} opacity={0.3} size={64} />
            <Text style={[typeScale.cardSerif, { color: colors.text, marginTop: 8 }]}>
              Shelf is calm &amp; clear.
            </Text>
            <Text
              style={[
                typeScale.meta,
                { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
              ]}
            >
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
                {/* Line 1: Crisp Title Case Product Name */}
                <Text
                  style={[typeScale.itemTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.product?.name || 'Unnamed Item'}
                </Text>

                {/* Line 2: Quiet Brand / Zone / Date */}
                <Text
                  style={[
                    typeScale.meta,
                    { color: colors.textSecondary, marginTop: 2, marginBottom: 9 },
                  ]}
                  numberOfLines={1}
                >
                  {[
                    item.product?.brand,
                    !location && item.location?.name,
                    formatDisplayDate(item.expiry_date, settings.dateFormat),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>

                {/* Line 3: Urgent Status Badge + Inline Quantity Stepper */}
                <View style={styles.cardBottomRow}>
                  <StatusBadge
                    status={item.status}
                    label={formatRelativeExpiry(item.expiry_date)}
                    compact
                  />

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
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 96,
  },
  editorialHeader: {
    marginBottom: 18,
    position: 'relative',
    paddingRight: 48,
  },
  headerLeaf: {
    position: 'absolute',
    right: -12,
    top: -12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    padding: 0,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    marginBottom: 12,
  },
  productPhoto: {
    width: 70,
    height: 70,
    borderRadius: 11,
  },
  cardBody: {
    flex: 1,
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
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 2,
  },
  stepBtn: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 13,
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
});
