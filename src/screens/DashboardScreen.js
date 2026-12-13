import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { WaveDivider } from '../components/WaveDivider';
import { StatusBadge } from '../components/StatusBadge';
import { AddLocationModal } from '../components/AddLocationModal';
import { EXPIRY_STATUS, formatDisplayDate, formatRelativeExpiry } from '../utils/expiry';

export function DashboardScreen({ onOpenLocation, onOpenExpiring, onSelectItem }) {
  const { colors, isDark, setPreference } = useTheme();
  const { user } = useAuth();
  const { locations, items, summary, syncState, addLocation } = useInventory();
  const { settings } = useSettings();

  const [query, setQuery] = useState('');
  const [showAddZone, setShowAddZone] = useState(false);

  const locationStats = useMemo(() => {
    const map = {};
    for (const loc of locations) {
      map[loc.id] = { total: 0, expired: 0, soon: 0 };
    }
    for (const item of items) {
      const bucket = map[item.location_id];
      if (!bucket) continue;
      bucket.total += 1;
      if (item.status === EXPIRY_STATUS.EXPIRED) bucket.expired += 1;
      else if (item.status === EXPIRY_STATUS.EXPIRING_SOON) bucket.soon += 1;
    }
    return map;
  }, [locations, items]);

  // Global search across all storage zones
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items.filter((item) => {
      const name = item.product?.name?.toLowerCase() || '';
      const brand = item.product?.brand?.toLowerCase() || '';
      const loc = item.location?.name?.toLowerCase() || '';
      return name.includes(q) || brand.includes(q) || loc.includes(q);
    });
  }, [query, items]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cozy Top Brand Header */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Text style={[styles.brandWordmark, { color: colors.primary }]}>Expira</Text>
          <View
            style={[
              styles.syncChip,
              { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={user?.isGuest ? 'phone-portrait-outline' : 'cloud-done-outline'}
              size={12}
              color={colors.primary}
            />
            <Text style={[styles.syncChipText, { color: colors.primary }]}>
              {user?.isGuest
                ? 'Local'
                : syncState.status === 'syncing'
                ? 'Syncing...'
                : 'Synced'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => setPreference(isDark ? 'light' : 'dark')}
          style={[
            styles.iconCircle,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityLabel="Switch light or dark mode"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <WaveDivider />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting Row */}
        <View style={styles.greetingRow}>
          <View>
            <Text style={[styles.greetingSub, { color: colors.textSecondary }]}>
              What's fresh today?
            </Text>
            <Text style={[styles.greetingName, { color: colors.text }]}>
              {user?.name || 'My Pantry'}
            </Text>
          </View>
          <View
            style={[
              styles.totalPill,
              { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.totalPillNum, { color: colors.primary }]}>
              {summary.total}
            </Text>
            <Text style={[styles.totalPillLabel, { color: colors.textSecondary }]}>
              items
            </Text>
          </View>
        </View>

        {/* Top Expiry Summary Banner */}
        <Pressable
          onPress={onOpenExpiring}
          style={({ pressed }) => [
            styles.summaryBanner,
            {
              backgroundColor: colors.surfaceAccent,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.92 },
          ]}
        >
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.statusExpired }]}>
              {summary.expired}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Expired
            </Text>
          </View>

          <View style={[styles.summaryDivider, { backgroundColor: colors.borderStrong }]} />

          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.statusSoon }]}>
              {summary.expiringSoon}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Expiring Soon
            </Text>
          </View>

          <View style={[styles.summaryDivider, { backgroundColor: colors.borderStrong }]} />

          <View style={styles.summaryCol}>
            <Text style={[styles.summaryNum, { color: colors.statusValid }]}>
              {summary.valid}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Fresh
            </Text>
          </View>
        </Pressable>

        {/* Global Search Bar */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search all shelves (e.g., Milk, Oats)..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {Boolean(query) && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Global Search Results OR Storage Locations Grid */}
        {query.trim().length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Search Results ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="search-outline" size={28} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No matching items
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Looks like you don't have "{query.trim()}" in stock yet.
                </Text>
              </View>
            ) : (
              searchResults.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => (onSelectItem ? onSelectItem(item) : onOpenLocation(item.location))}
                  style={[
                    styles.searchResultCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, { color: colors.text }]}>
                      {item.product?.name}
                    </Text>
                    <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                      {item.location?.name} · Qty {item.quantity} {item.unit} ·{' '}
                      {formatDisplayDate(item.expiry_date, settings.dateFormat)}
                    </Text>
                  </View>
                  <StatusBadge
                    status={item.status}
                    label={formatRelativeExpiry(item.expiry_date)}
                    compact
                  />
                </Pressable>
              ))
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Storage Zones
              </Text>
              <Pressable
                onPress={() => setShowAddZone(true)}
                style={[
                  styles.addZoneChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="add" size={15} color={colors.primary} />
                <Text style={[styles.addZoneText, { color: colors.primary }]}>New Zone</Text>
              </Pressable>
            </View>

            <View style={styles.grid}>
              {locations.map((loc) => {
                const stat = locationStats[loc.id] || { total: 0, expired: 0, soon: 0 };
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => onOpenLocation(loc)}
                    style={({ pressed }) => [
                      styles.zoneCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
                    ]}
                  >
                    <View style={styles.zoneCardTop}>
                      <View
                        style={[
                          styles.zoneIconWrap,
                          { backgroundColor: colors.surfaceAccent },
                        ]}
                      >
                        <Ionicons name={loc.icon_name} size={22} color={colors.primary} />
                      </View>
                      {(stat.expired > 0 || stat.soon > 0) && (
                        <View
                          style={[
                            styles.alertDot,
                            {
                              backgroundColor:
                                stat.expired > 0 ? colors.statusExpired : colors.statusSoon,
                            },
                          ]}
                        />
                      )}
                    </View>

                    <Text style={[styles.zoneName, { color: colors.text }]} numberOfLines={1}>
                      {loc.name}
                    </Text>
                    <Text style={[styles.zoneCount, { color: colors.textSecondary }]}>
                      {stat.total === 1 ? '1 item' : `${stat.total} items`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <AddLocationModal
        visible={showAddZone}
        onClose={() => setShowAddZone(false)}
        onSave={addLocation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandWordmark: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  syncChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  greetingSub: {
    fontSize: 13,
    fontWeight: '500',
  },
  greetingName: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  totalPillNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  totalPillLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 10,
    marginBottom: 16,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNum: {
    fontSize: 24,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    opacity: 0.5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  addZoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  addZoneText: {
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  zoneCard: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
  },
  zoneCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  zoneIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  zoneName: {
    fontSize: 15,
    fontWeight: '700',
  },
  zoneCount: {
    fontSize: 12,
    marginTop: 3,
    fontWeight: '500',
  },
  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemMeta: {
    fontSize: 12,
    marginTop: 3,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 26,
    borderRadius: 18,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
