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
import { typeScale } from '../theme/typography';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusBadge } from '../components/StatusBadge';
import { DepleteModal } from '../components/DepleteModal';
import { getItemImageSource } from '../assets/media';
import {
  EXPIRY_STATUS,
  formatDisplayDate,
  formatRelativeExpiry,
  getDaysRemaining,
} from '../utils/expiry';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: EXPIRY_STATUS.EXPIRED, label: 'Expired' },
  { key: EXPIRY_STATUS.EXPIRING_SOON, label: 'Soon' },
  { key: EXPIRY_STATUS.VALID, label: 'Fresh' },
];

function getUrgencyBucket(expiryDateStr) {
  const days = getDaysRemaining(expiryDateStr);
  if (days < 0) return { key: 'EXPIRED', label: 'Expired', order: 0 };
  if (days <= 3) return { key: 'NEXT_3', label: 'Next 3 Days', order: 1 };
  if (days <= 7) return { key: 'THIS_WEEK', label: 'This Week', order: 2 };
  return { key: 'LATER', label: 'Later', order: 3 };
}

/**
 * MOYA-inspired Rescue Hub & Storage Zone View:
 * - Value at Risk highlight banner (+ one-tap Clear Expired confirmation)
 * - Live count badges on filter pills
 * - Soonest Expiry vs Highest Value sort toggle
 * - Urgency timeline grouping + 1-tap Consume / Discard on cards
 */
export function LocationDetailScreen({ location = null, onBack, onSelectItem }) {
  const { colors } = useTheme();
  const { items, adjustQuantity, resolveItem, deleteLocation } = useInventory();
  const { settings, formatMoney } = useSettings();

  const [filter, setFilter] = useState(location ? 'ALL' : EXPIRY_STATUS.EXPIRING_SOON);
  const [sortBy, setSortBy] = useState('soonest'); // 'soonest' | 'value'
  const [search, setSearch] = useState('');
  const [depletingItem, setDepletingItem] = useState(null);
  const [confirmClearExpired, setConfirmClearExpired] = useState(false);
  const [confirmDeleteZone, setConfirmDeleteZone] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  // Items scoped to this zone (or all zones when in global Watchlist)
  const scopedItems = useMemo(() => {
    if (!location) return items;
    return items.filter((item) => item.location_id === location.id);
  }, [items, location]);

  // Live counts per status pill + Value at Risk summary
  const metrics = useMemo(() => {
    const counts = {
      ALL: scopedItems.length,
      [EXPIRY_STATUS.EXPIRED]: 0,
      [EXPIRY_STATUS.EXPIRING_SOON]: 0,
      [EXPIRY_STATUS.VALID]: 0,
    };
    let atRiskValue = 0;
    let atRiskCount = 0;
    const expiredList = [];

    for (const item of scopedItems) {
      counts[item.status] = (counts[item.status] || 0) + 1;
      if (
        item.status === EXPIRY_STATUS.EXPIRED ||
        item.status === EXPIRY_STATUS.EXPIRING_SOON
      ) {
        atRiskCount += 1;
        atRiskValue += (Number(item.unit_price) || 0) * Math.max(1, item.quantity || 1);
      }
      if (item.status === EXPIRY_STATUS.EXPIRED) {
        expiredList.push(item);
      }
    }

    return { counts, atRiskValue, atRiskCount, expiredList };
  }, [scopedItems]);

  // Filtered + sorted items
  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = scopedItems.filter((item) => {
      if (filter !== 'ALL' && item.status !== filter) return false;
      if (q) {
        const name = item.product?.name?.toLowerCase() || '';
        const brand = item.product?.brand?.toLowerCase() || '';
        const loc = item.location?.name?.toLowerCase() || '';
        if (!name.includes(q) && !brand.includes(q) && !loc.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'value') {
      return [...filtered].sort((a, b) => {
        const valA = (Number(a.unit_price) || 0) * Math.max(1, a.quantity || 1);
        const valB = (Number(b.unit_price) || 0) * Math.max(1, b.quantity || 1);
        return valB - valA || a.expiry_date.localeCompare(b.expiry_date);
      });
    }

    return [...filtered].sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
  }, [scopedItems, filter, search, sortBy]);

  // Group into timeline sections when sorted by Soonest
  const groupedSections = useMemo(() => {
    if (sortBy === 'value') {
      return visibleItems.length > 0
        ? [{ key: 'BY_VALUE', label: 'Highest Value First', items: visibleItems }]
        : [];
    }

    const map = {};
    for (const item of visibleItems) {
      const bucket = getUrgencyBucket(item.expiry_date);
      if (!map[bucket.key]) {
        map[bucket.key] = { ...bucket, items: [] };
      }
      map[bucket.key].items.push(item);
    }

    return Object.values(map).sort((a, b) => a.order - b.order);
  }, [visibleItems, sortBy]);

  const handleStep = async (item, delta) => {
    const res = await adjustQuantity(item.id, delta);
    if (res?.depleted) {
      setDepletingItem(res.item || item);
    }
  };

  const handleQuickResolve = async (item, action) => {
    await resolveItem(item, action);
    showToast(
      `${item.product?.name || 'Item'} logged as ${
        action === 'CONSUMED' ? 'Consumed' : 'Discarded'
      }`
    );
  };

  const handleClearAllExpired = async () => {
    const count = metrics.expiredList.length;
    setConfirmClearExpired(false);
    for (const expItem of metrics.expiredList) {
      await resolveItem(expItem, 'DISCARDED');
    }
    showToast(`Cleared ${count} expired ${count === 1 ? 'item' : 'items'}`);
  };

  const handleDeleteZone = async () => {
    if (!location || location.id === 'loc-other') return;
    setConfirmDeleteZone(false);
    await deleteLocation(location.id);
    if (onBack) onBack();
  };

  const canDeleteZone = Boolean(location && location.id !== 'loc-other');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader onBack={onBack} />

      {Boolean(toastMsg) && (
        <View
          style={[
            styles.toastBanner,
            { backgroundColor: colors.dockBg, borderColor: colors.primary },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={colors.dockIconActive} />
          <Text style={[styles.toastText, { color: colors.dockIconActive }]}>
            {toastMsg}
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Serif Screen Anchor */}
        <View style={styles.editorialHeader}>
          <View style={styles.titleActionRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 4 }]}>
                {location ? 'Storage Zone' : 'Priority Watchlist'}
              </Text>
              <Text style={[typeScale.screenTitle, { color: colors.text }]}>
                {location ? location.name : 'Expiring Watchlist'}
              </Text>
            </View>

            {canDeleteZone && !confirmDeleteZone && (
              <Pressable
                onPress={() => setConfirmDeleteZone(true)}
                style={[
                  styles.deleteZoneIconBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                ]}
                accessibilityLabel={`Delete ${location.name} zone`}
              >
                <Ionicons name="trash-outline" size={16} color={colors.statusExpired} />
              </Pressable>
            )}
          </View>

          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 4 }]}>
            {location
              ? 'Sorted by urgency so nothing in this zone goes unnoticed.'
              : 'Rescue soon-to-expire items and protect your pantry budget.'}
          </Text>

          {confirmDeleteZone && location && (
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
                {scopedItems.length > 0
                  ? `Move ${scopedItems.length} ${
                      scopedItems.length === 1 ? 'item' : 'items'
                    } to Other and delete "${location.name}"?`
                  : `Delete "${location.name}" zone?`}
              </Text>
              <Pressable
                onPress={() => setConfirmDeleteZone(false)}
                style={styles.confirmCancel}
              >
                <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleDeleteZone}
                style={[styles.confirmGo, { backgroundColor: colors.statusExpired }]}
              >
                <Text style={styles.confirmGoText}>Delete</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Value at Risk Highlight Banner */}
        <View
          style={[
            styles.highlightCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.highlightTop}>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  typeScale.eyebrow,
                  {
                    color:
                      metrics.atRiskCount > 0 ? colors.statusSoon : colors.statusValid,
                    marginBottom: 4,
                  },
                ]}
              >
                {metrics.atRiskCount > 0 ? 'Value at Risk' : 'Pantry Status'}
              </Text>
              <Text style={[typeScale.screenTitle, { color: colors.text }]}>
                {metrics.atRiskCount > 0
                  ? metrics.atRiskValue > 0
                    ? formatMoney(metrics.atRiskValue)
                    : `${metrics.atRiskCount} ${
                        metrics.atRiskCount === 1 ? 'item' : 'items'
                      } at risk`
                  : 'All clear & fresh'}
              </Text>
              <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 3 }]}>
                {metrics.atRiskCount > 0
                  ? `${metrics.counts[EXPIRY_STATUS.EXPIRED]} expired · ${
                      metrics.counts[EXPIRY_STATUS.EXPIRING_SOON]
                    } expiring soon`
                  : `${metrics.counts[EXPIRY_STATUS.VALID]} fresh batches in good standing`}
              </Text>
            </View>

            {metrics.expiredList.length > 0 && !confirmClearExpired && (
              <Pressable
                onPress={() => setConfirmClearExpired(true)}
                style={[
                  styles.clearExpiredBtn,
                  {
                    backgroundColor: colors.statusExpiredBg,
                    borderColor: colors.statusExpiredBorder,
                  },
                ]}
              >
                <Ionicons name="trash-outline" size={14} color={colors.statusExpired} />
                <Text style={[styles.clearExpiredText, { color: colors.statusExpired }]}>
                  Clear ({metrics.expiredList.length})
                </Text>
              </Pressable>
            )}
          </View>

          {confirmClearExpired && (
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
                Discard all {metrics.expiredList.length} expired items?
              </Text>
              <Pressable
                onPress={() => setConfirmClearExpired(false)}
                style={styles.confirmCancel}
              >
                <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleClearAllExpired}
                style={[styles.confirmGo, { backgroundColor: colors.statusExpired }]}
              >
                <Text style={styles.confirmGoText}>Discard</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Live Count Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count = metrics.counts[f.key] || 0;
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
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.20)'
                        : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countPillText,
                      { color: active ? colors.textOnPrimary : colors.textSecondary },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Search + Sort Toggle Row */}
        <View style={styles.searchSortRow}>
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
              style={[
                styles.searchInput,
                { color: colors.text },
                Platform.OS === 'web' && { outlineStyle: 'none' },
              ]}
            />
          </View>

          <Pressable
            onPress={() =>
              setSortBy((prev) => (prev === 'soonest' ? 'value' : 'soonest'))
            }
            style={[
              styles.sortBtn,
              { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            ]}
          >
            <Ionicons
              name={sortBy === 'soonest' ? 'time-outline' : 'cash-outline'}
              size={14}
              color={colors.primary}
            />
            <Text style={[styles.sortBtnText, { color: colors.text }]}>
              {sortBy === 'soonest' ? 'Soonest' : 'Value'}
            </Text>
          </Pressable>
        </View>

        {/* Grouped Urgency Timeline Sections */}
        {groupedSections.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="checkmark-circle-outline" size={28} color={colors.primary} />
            <Text style={[typeScale.cardSerif, { color: colors.text, marginTop: 8 }]}>
              Shelf is calm &amp; clear.
            </Text>
            <Text
              style={[
                typeScale.meta,
                { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
              ]}
            >
              No items match this filter. Try switching tabs or tap + to add an item.
            </Text>
          </View>
        ) : (
          groupedSections.map((section) => (
            <View key={section.key} style={styles.timelineSection}>
              <View style={styles.timelineHeader}>
                <Text
                  style={[
                    typeScale.eyebrow,
                    {
                      color:
                        section.key === 'EXPIRED'
                          ? colors.statusExpired
                          : section.key === 'NEXT_3'
                          ? colors.statusSoon
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {section.label} ({section.items.length})
                </Text>
                <View style={[styles.timelineRule, { backgroundColor: colors.border }]} />
              </View>

              {section.items.map((item) => {
                const batchValue =
                  (Number(item.unit_price) || 0) * Math.max(1, item.quantity || 1);

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onSelectItem && onSelectItem(item)}
                    style={({ pressed }) => [
                      styles.itemCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      pressed && { opacity: 0.94 },
                    ]}
                  >
                    <View style={styles.cardMainRow}>
                      <Image
                        source={getItemImageSource(item)}
                        style={styles.productPhoto}
                        resizeMode="cover"
                      />

                      <View style={styles.cardBody}>
                        <View style={styles.namePriceRow}>
                          <Text
                            style={[typeScale.itemTitle, { color: colors.text, flex: 1 }]}
                            numberOfLines={1}
                          >
                            {item.product?.name || 'Unnamed Item'}
                          </Text>
                          {batchValue > 0 && (
                            <Text style={[styles.priceTag, { color: colors.textSecondary }]}>
                              {formatMoney(batchValue)}
                            </Text>
                          )}
                        </View>

                        <Text
                          style={[
                            typeScale.meta,
                            { color: colors.textSecondary, marginTop: 2, marginBottom: 8 },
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
                    </View>

                    {/* 1-Tap Quick Consume / Discard Action Footer */}
                    <View
                      style={[
                        styles.quickFooter,
                        { borderTopColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => handleQuickResolve(item, 'CONSUMED')}
                        style={({ pressed }) => [
                          styles.quickAction,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={15}
                          color={colors.statusValid}
                        />
                        <Text style={[styles.quickActionText, { color: colors.statusValid }]}>
                          Consumed
                        </Text>
                      </Pressable>

                      <View style={[styles.quickSep, { backgroundColor: colors.border }]} />

                      <Pressable
                        onPress={() => handleQuickResolve(item, 'DISCARDED')}
                        style={({ pressed }) => [
                          styles.quickAction,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color={colors.statusExpired}
                        />
                        <Text
                          style={[styles.quickActionText, { color: colors.statusExpired }]}
                        >
                          Discard
                        </Text>
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      <DepleteModal
        item={depletingItem}
        onClose={() => setDepletingItem(null)}
        onConfirm={async (item, action) => {
          setDepletingItem(null);
          await handleQuickResolve(item, action);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toastBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 96,
  },
  editorialHeader: {
    marginBottom: 16,
  },
  titleActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  deleteZoneIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 16,
  },
  highlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearExpiredBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  clearExpiredText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  confirmBar: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  filterRow: {
    gap: 8,
    paddingBottom: 2,
    marginBottom: 12,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 7,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  countPill: {
    minWidth: 20,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  searchSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    padding: 0,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  sortBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timelineSection: {
    marginBottom: 14,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  timelineRule: {
    flex: 1,
    height: 1,
  },
  itemCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
  },
  productPhoto: {
    width: 68,
    height: 68,
    borderRadius: 11,
  },
  cardBody: {
    flex: 1,
  },
  namePriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priceTag: {
    fontSize: 12,
    fontWeight: '700',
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
  quickFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  quickSep: {
    width: 1,
    height: 18,
  },
  emptyState: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 8,
  },
});
