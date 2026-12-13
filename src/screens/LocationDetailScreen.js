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
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { WaveDivider } from '../components/WaveDivider';
import { StatusBadge } from '../components/StatusBadge';
import { DepleteModal } from '../components/DepleteModal';
import { EXPIRY_STATUS, formatDisplayDate, formatRelativeExpiry } from '../utils/expiry';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: EXPIRY_STATUS.EXPIRED, label: 'Expired' },
  { key: EXPIRY_STATUS.EXPIRING_SOON, label: 'Soon' },
  { key: EXPIRY_STATUS.VALID, label: 'Valid' },
];

/**
 * Serves both as a Location Detail View (when `location` is provided)
 * and as the global Expiring Soon / All Items view (when `location` is null).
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
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
        ) : (
          <View style={[styles.backBtn, { backgroundColor: colors.surfaceAccent, borderColor: colors.border }]}>
            <Ionicons name="time-outline" size={18} color={colors.primary} />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {location ? location.name : 'Expiring Watchlist'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Sorted by soonest expiry date first
          </Text>
        </View>
      </View>

      <WaveDivider />

      {/* Search & Filter Chips */}
      <View style={styles.controls}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Filter items..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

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
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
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
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="sparkles-outline" size={30} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              All clear here!
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Tap the + button below to add items to {location ? location.name : 'your pantry'}.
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
              <View style={styles.cardTop}>
                {item.product?.image_path ? (
                  <Image
                    source={{ uri: item.product.image_path }}
                    style={styles.thumb}
                  />
                ) : (
                  <View
                    style={[
                      styles.thumbPlaceholder,
                      { backgroundColor: colors.surfaceAccent },
                    ]}
                  >
                    <Ionicons
                      name={item.location?.icon_name || 'cube-outline'}
                      size={18}
                      color={colors.primary}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemName, { color: colors.text }]}>
                    {item.product?.name}
                  </Text>
                  <Text style={[styles.itemBrand, { color: colors.textSecondary }]}>
                    {[item.product?.brand, !location && item.location?.name]
                      .filter(Boolean)
                      .join(' · ') || 'Pantry item'}
                  </Text>
                </View>
                <StatusBadge
                  status={item.status}
                  label={formatRelativeExpiry(item.expiry_date)}
                  compact
                />
              </View>

              <View style={styles.cardBottom}>
                <View style={styles.dateRow}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                  <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                    {formatDisplayDate(item.expiry_date, settings.dateFormat)}
                  </Text>
                </View>

                {/* Inline Quantity Stepper */}
                <View
                  style={[
                    styles.stepper,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <Pressable
                    onPress={() => handleStep(item, -1)}
                    style={styles.stepBtn}
                    accessibilityLabel="Decrease quantity"
                  >
                    <Ionicons name="remove" size={16} color={colors.primary} />
                  </Pressable>
                  <Text style={[styles.qtyText, { color: colors.text }]}>
                    {item.quantity} {item.unit}
                  </Text>
                  <Pressable
                    onPress={() => handleStep(item, 1)}
                    style={styles.stepBtn}
                    accessibilityLabel="Increase quantity"
                  >
                    <Ionicons name="add" size={16} color={colors.primary} />
                  </Pressable>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  controls: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 110,
  },
  itemCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  thumb: {
    width: 42,
    height: 42,
    borderRadius: 12,
  },
  thumbPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
  },
  itemBrand: {
    fontSize: 12,
    marginTop: 2,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
