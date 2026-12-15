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
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusBadge } from '../components/StatusBadge';
import { AddLocationModal } from '../components/AddLocationModal';
import { DepleteModal } from '../components/DepleteModal';
import {
  getItemImageSource,
  getZoneImageSource,
  HERO_PANTRY_IMAGE,
} from '../assets/media';
import {
  EXPIRY_STATUS,
  addDaysToDate,
  formatDisplayDate,
  formatRelativeExpiry,
  parseLocalDate,
} from '../utils/expiry';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardScreen({
  onOpenLocation,
  onOpenExpiring,
  onSelectItem,
  onRestockProduct,
}) {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { locations, items, logs, summary, addLocation, resolveItem } = useInventory();
  const { settings } = useSettings();

  const [query, setQuery] = useState('');
  const [showAddZone, setShowAddZone] = useState(false);
  const [showAllZones, setShowAllZones] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [depletingItem, setDepletingItem] = useState(null);

  // Build next 7 calendar days for the interactive Expiry Calendar Strip
  const weekDays = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const itemsByDate = {};
    for (const item of items) {
      const key = String(item.expiry_date || '').split('T')[0];
      if (!key) continue;
      if (!itemsByDate[key]) itemsByDate[key] = [];
      itemsByDate[key].push(item);
    }

    return Array.from({ length: 7 }, (_, idx) => {
      const dateStr = addDaysToDate(idx);
      const d = parseLocalDate(dateStr);
      const dayItems = itemsByDate[dateStr] || [];
      return {
        dateStr,
        dayShort: idx === 0 ? 'Today' : dayNames[d.getDay()],
        dayNum: d.getDate(),
        items: dayItems,
        isToday: idx === 0,
      };
    });
  }, [items]);

  const selectedDayObj = useMemo(
    () => weekDays.find((d) => d.dateStr === selectedDay) || null,
    [weekDays, selectedDay]
  );

  // Top 4 soonest-expiring items across all zones for the "Use Soon" Priority Shelf
  const priorityItems = useMemo(() => {
    return items.slice(0, 4);
  }, [items]);

  // Up to 4 unique recently finished products for the "Quick Restock" shelf
  const restockItems = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const entry of logs) {
      if (!entry.product_id || seen.has(entry.product_id)) continue;
      seen.add(entry.product_id);
      list.push(entry);
      if (list.length >= 4) break;
    }
    return list;
  }, [logs]);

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

  const attentionCount = summary.expired + summary.expiringSoon;
  const heroHeadline =
    attentionCount === 0
      ? 'All shelves\nare fresh'
      : attentionCount === 1
      ? '1 item needs\nattention'
      : `${attentionCount} items need\nattention`;

  const heroSub =
    attentionCount === 0
      ? `${summary.valid} fresh items organized`
      : `${summary.expired} expired · ${summary.expiringSoon} soon · ${summary.valid} fresh`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader onOpenWatchlist={onOpenExpiring} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Calm Editorial Greeting */}
        <View style={styles.greetingBlock}>
          <Text style={[typeScale.screenTitle, { color: colors.text }]}>
            {getTimeGreeting()}, {user?.name || 'My Pantry'}.
          </Text>
          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 3 }]}>
            Here is what's fresh in your kitchen today.
          </Text>
        </View>

        {/* 2. Primary Focal Point — Seamless Full-Bleed Editorial Hero Card */}
        <Pressable
          onPress={onOpenExpiring}
          style={({ pressed }) => [
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && { opacity: 0.95 },
          ]}
        >
          <Image
            source={HERO_PANTRY_IMAGE}
            style={styles.heroBgImg}
            resizeMode="cover"
          />
          <View
            style={[
              styles.heroContent,
              isDark && { backgroundColor: 'rgba(22, 25, 19, 0.56)' },
            ]}
          >
            <View style={styles.heroTextCol}>
              <Text
                style={[
                  typeScale.eyebrow,
                  { color: isDark ? colors.primary : '#3B4431', marginBottom: 6 },
                ]}
              >
                FRESHNESS CHECK
              </Text>
              <Text
                style={[
                  typeScale.heroTitle,
                  { color: isDark ? colors.text : '#23261E' },
                ]}
              >
                {heroHeadline}
              </Text>
              <Text
                style={[
                  typeScale.meta,
                  {
                    color: isDark ? colors.textSecondary : '#5A574D',
                    marginTop: 5,
                    marginBottom: 14,
                  },
                ]}
              >
                {heroSub}
              </Text>

              <View
                style={[
                  styles.heroPillBtn,
                  { backgroundColor: isDark ? colors.primary : '#3B4431' },
                ]}
              >
                <Text
                  style={[
                    typeScale.pillLabel,
                    { color: isDark ? colors.textOnPrimary : '#ECE3D5' },
                  ]}
                >
                  Review Now
                </Text>
              </View>
            </View>
          </View>
        </Pressable>

        {/* 3. Circular Photographic Storage Zones */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
              Storage Zones
            </Text>
            {locations.length > 3 && (
              <Pressable onPress={() => setShowAllZones((prev) => !prev)}>
                <Text
                  style={[
                    styles.sectionAction,
                    { color: colors.textSecondary, textDecorationLine: 'underline' },
                  ]}
                >
                  {showAllZones ? 'Show Less' : 'View All'}
                </Text>
              </Pressable>
            )}
          </View>

          {showAllZones ? (
            <View style={styles.zonesGrid}>
              {locations.map((loc) => {
                const stat = locationStats[loc.id] || { total: 0, expired: 0, soon: 0 };
                const zoneImg = getZoneImageSource(loc);
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => onOpenLocation(loc)}
                    style={({ pressed }) => [
                      styles.zoneGridItem,
                      pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                    ]}
                  >
                    <View
                      style={[
                        styles.circleFrame,
                        { borderColor: colors.border, backgroundColor: colors.surface },
                      ]}
                    >
                      {zoneImg ? (
                        <Image
                          source={zoneImg}
                          style={styles.circlePhoto}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.circleIconFallback,
                            { backgroundColor: colors.surfaceAccent },
                          ]}
                        >
                          <Ionicons
                            name={loc.icon_name || 'cube-outline'}
                            size={24}
                            color={colors.primary}
                          />
                        </View>
                      )}
                      {(stat.expired > 0 || stat.soon > 0) && (
                        <View
                          style={[
                            styles.zoneStatusDot,
                            {
                              backgroundColor:
                                stat.expired > 0 ? colors.statusExpired : colors.statusSoon,
                              borderColor: colors.background,
                            },
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[typeScale.zoneTitle, styles.zoneLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {loc.name}
                    </Text>
                    <Text style={[styles.zoneCount, { color: colors.textMuted }]}>
                      {stat.total} {stat.total === 1 ? 'item' : 'items'}
                    </Text>
                  </Pressable>
                );
              })}

              {/* Circular "+ Add Zone" tile at the end of the grid */}
              <Pressable
                onPress={() => setShowAddZone(true)}
                style={({ pressed }) => [
                  styles.zoneGridItem,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
                ]}
              >
                <View
                  style={[
                    styles.addCircleFrame,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                  ]}
                >
                  <Ionicons name="add" size={24} color={colors.primary} />
                </View>
                <Text
                  style={[typeScale.zoneTitle, styles.zoneLabel, { color: colors.primary }]}
                  numberOfLines={1}
                >
                  Add Zone
                </Text>
                <Text style={[styles.zoneCount, { color: colors.textMuted }]}>Custom</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.zonesScroll}
            >
              {locations.map((loc) => {
                const stat = locationStats[loc.id] || { total: 0, expired: 0, soon: 0 };
                const zoneImg = getZoneImageSource(loc);
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => onOpenLocation(loc)}
                    style={({ pressed }) => [
                      styles.zoneCircleItem,
                      pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                    ]}
                  >
                    <View
                      style={[
                        styles.circleFrame,
                        { borderColor: colors.border, backgroundColor: colors.surface },
                      ]}
                    >
                      {zoneImg ? (
                        <Image
                          source={zoneImg}
                          style={styles.circlePhoto}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.circleIconFallback,
                            { backgroundColor: colors.surfaceAccent },
                          ]}
                        >
                          <Ionicons
                            name={loc.icon_name || 'cube-outline'}
                            size={24}
                            color={colors.primary}
                          />
                        </View>
                      )}
                      {(stat.expired > 0 || stat.soon > 0) && (
                        <View
                          style={[
                            styles.zoneStatusDot,
                            {
                              backgroundColor:
                                stat.expired > 0 ? colors.statusExpired : colors.statusSoon,
                              borderColor: colors.background,
                            },
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[typeScale.zoneTitle, styles.zoneLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {loc.name}
                    </Text>
                    <Text style={[styles.zoneCount, { color: colors.textMuted }]}>
                      {stat.total} {stat.total === 1 ? 'item' : 'items'}
                    </Text>
                  </Pressable>
                );
              })}

              {/* Circular "+ Add Zone" tile at the end of the horizontal row */}
              <Pressable
                onPress={() => setShowAddZone(true)}
                style={({ pressed }) => [
                  styles.zoneCircleItem,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
                ]}
              >
                <View
                  style={[
                    styles.addCircleFrame,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                  ]}
                >
                  <Ionicons name="add" size={24} color={colors.primary} />
                </View>
                <Text
                  style={[typeScale.zoneTitle, styles.zoneLabel, { color: colors.primary }]}
                  numberOfLines={1}
                >
                  Add Zone
                </Text>
                <Text style={[styles.zoneCount, { color: colors.textMuted }]}>Custom</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>

        {/* 4. Interactive 7-Day Expiry Calendar Strip */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
              This Week
            </Text>
            {selectedDay && (
              <Pressable onPress={() => setSelectedDay(null)}>
                <Text style={[styles.sectionAction, { color: colors.primary }]}>
                  Clear
                </Text>
              </Pressable>
            )}
          </View>

          <View
            style={[
              styles.weekStrip,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {weekDays.map((day) => {
              const isSelected = selectedDay === day.dateStr;
              const hasItems = day.items.length > 0;
              return (
                <Pressable
                  key={day.dateStr}
                  onPress={() =>
                    setSelectedDay((prev) =>
                      prev === day.dateStr ? null : day.dateStr
                    )
                  }
                  style={[
                    styles.dayCell,
                    isSelected && { backgroundColor: colors.primary },
                    !isSelected &&
                      day.isToday && {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.borderStrong,
                        borderWidth: 1,
                      },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayShort,
                      {
                        color: isSelected
                          ? colors.textOnPrimary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {day.dayShort}
                  </Text>
                  <Text
                    style={[
                      styles.dayNum,
                      { color: isSelected ? colors.textOnPrimary : colors.text },
                    ]}
                  >
                    {day.dayNum}
                  </Text>
                  <View
                    style={[
                      styles.dayDot,
                      {
                        backgroundColor: hasItems
                          ? isSelected
                            ? colors.textOnPrimary
                            : day.isToday
                            ? colors.statusExpired
                            : colors.statusSoon
                          : 'transparent',
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>

          {selectedDayObj && (
            <View
              style={[
                styles.dayPeekCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 6 }]}>
                {formatDisplayDate(selectedDayObj.dateStr, settings.dateFormat)}
              </Text>
              {selectedDayObj.items.length === 0 ? (
                <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                  Nothing expiring on this day — all clear!
                </Text>
              ) : (
                selectedDayObj.items.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      onSelectItem ? onSelectItem(item) : onOpenLocation(item.location)
                    }
                    style={styles.dayPeekRow}
                  >
                    <Image
                      source={getItemImageSource(item)}
                      style={styles.dayPeekThumb}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typeScale.zoneTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {item.product?.name}
                      </Text>
                      <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                        {item.location?.name} · {item.quantity} {item.unit}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={colors.textMuted}
                    />
                  </Pressable>
                ))
              )}
            </View>
          )}
        </View>

        {/* 5. Quick Global Search */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search all shelves..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {Boolean(query) && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* 6. Search Results OR "Use Soon" Priority Shelf + Editorial Insight Card */}
        {query.trim().length > 0 ? (
          <View style={styles.resultsBlock}>
            <Text style={[typeScale.eyebrow, { color: colors.textSecondary, marginBottom: 10 }]}>
              Matching Items ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[typeScale.itemTitle, { color: colors.text }]}>
                  No match for "{query.trim()}"
                </Text>
                <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 4 }]}>
                  Tap + in the bottom bar to add it to your pantry.
                </Text>
              </View>
            ) : (
              searchResults.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    onSelectItem ? onSelectItem(item) : onOpenLocation(item.location)
                  }
                  style={[
                    styles.resultCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Image
                    source={getItemImageSource(item)}
                    style={styles.resultThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[typeScale.itemTitle, { color: colors.text }]} numberOfLines={1}>
                      {item.product?.name}
                    </Text>
                    <Text style={[typeScale.meta, { color: colors.textSecondary, marginTop: 2 }]}>
                      {item.location?.name} · {item.quantity} {item.unit} ·{' '}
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
          <>
            {/* "Use Soon" Priority Shelf */}
            {priorityItems.length > 0 && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                    Use Soon
                  </Text>
                  <Pressable onPress={onOpenExpiring}>
                    <Text
                      style={[
                        styles.sectionAction,
                        { color: colors.textSecondary, textDecorationLine: 'underline' },
                      ]}
                    >
                      See All
                    </Text>
                  </Pressable>
                </View>

                {priorityItems.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      onSelectItem ? onSelectItem(item) : onOpenLocation(item.location)
                    }
                    style={({ pressed }) => [
                      styles.priorityCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      pressed && { opacity: 0.92 },
                    ]}
                  >
                    <Image
                      source={getItemImageSource(item)}
                      style={styles.priorityThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typeScale.itemTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {item.product?.name}
                      </Text>
                      <Text
                        style={[
                          typeScale.meta,
                          { color: colors.textSecondary, marginTop: 2, marginBottom: 6 },
                        ]}
                        numberOfLines={1}
                      >
                        {item.location?.name} · {item.quantity} {item.unit} ·{' '}
                        {formatDisplayDate(item.expiry_date, settings.dateFormat)}
                      </Text>
                      <StatusBadge
                        status={item.status}
                        label={formatRelativeExpiry(item.expiry_date)}
                        compact
                      />
                    </View>

                    <Pressable
                      onPress={() => setDepletingItem(item)}
                      style={[
                        styles.quickResolveBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                      accessibilityLabel={`Finish ${item.product?.name}`}
                    >
                      <Ionicons
                        name="checkmark"
                        size={17}
                        color={colors.primary}
                      />
                    </Pressable>
                  </Pressable>
                ))}
              </View>
            )}
            {/* Quick Restock Shelf (Recently Finished Items) */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[typeScale.eyebrow, { color: colors.textSecondary }]}>
                  Quick Restock
                </Text>
                {restockItems.length > 0 && (
                  <Text style={[typeScale.meta, { color: colors.textMuted }]}>
                    Recently finished
                  </Text>
                )}
              </View>

              {restockItems.length === 0 ? (
                <View
                  style={[
                    styles.restockEmpty,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="cart-outline" size={18} color={colors.textMuted} />
                  <Text style={[typeScale.meta, { color: colors.textSecondary, flex: 1 }]}>
                    Items you finish or discard will appear here for 1-tap restocking.
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.restockCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {restockItems.map((entry, idx) => (
                    <View key={entry.id}>
                      {idx > 0 && (
                        <View
                          style={[
                            styles.restockDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                      )}
                      <View style={styles.restockRow}>
                        <Image
                          source={getItemImageSource({ product: entry.product })}
                          style={styles.restockThumb}
                          resizeMode="cover"
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[typeScale.zoneTitle, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {entry.product?.name || 'Pantry Item'}
                          </Text>
                          <Text style={[typeScale.meta, { color: colors.textSecondary }]}>
                            {entry.action === 'CONSUMED' ? 'Consumed' : 'Discarded'} ·{' '}
                            {formatDisplayDate(entry.logged_at, settings.dateFormat)}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() =>
                            onRestockProduct && onRestockProduct(entry.product)
                          }
                          style={({ pressed }) => [
                            styles.restockBtn,
                            { backgroundColor: colors.primary },
                            pressed && { opacity: 0.85 },
                          ]}
                        >
                          <Ionicons name="add" size={14} color={colors.textOnPrimary} />
                          <Text
                            style={[
                              styles.restockBtnText,
                              { color: colors.textOnPrimary },
                            ]}
                          >
                            Restock
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <AddLocationModal
        visible={showAddZone}
        onClose={() => setShowAddZone(false)}
        onSave={addLocation}
      />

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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 96,
  },
  greetingBlock: {
    marginBottom: 18,
  },
  heroCard: {
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
  },
  heroBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    zIndex: 2,
  },
  heroTextCol: {
    width: '54%',
  },
  heroPillBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  zonesScroll: {
    paddingBottom: 4,
    gap: 14,
  },
  zonesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 16,
  },
  zoneGridItem: {
    width: '33.33%',
    alignItems: 'center',
  },
  zoneCircleItem: {
    width: 76,
    alignItems: 'center',
  },
  circleFrame: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.2,
    padding: 3,
    position: 'relative',
    marginBottom: 7,
  },
  addCircleFrame: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.4,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  circlePhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
  },
  circleIconFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneStatusDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  zoneLabel: {
    textAlign: 'center',
  },
  zoneCount: {
    fontSize: 11,
    marginTop: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    padding: 0,
  },
  resultsBlock: {
    marginTop: 2,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    marginBottom: 10,
  },
  resultThumb: {
    width: 50,
    height: 50,
    borderRadius: 10,
  },
  emptyCard: {
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 10,
    gap: 2,
  },
  dayShort: {
    fontSize: 10,
    fontWeight: '600',
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '700',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 2,
  },
  dayPeekCard: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  dayPeekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  dayPeekThumb: {
    width: 38,
    height: 38,
    borderRadius: 9,
  },
  priorityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    marginBottom: 10,
  },
  priorityThumb: {
    width: 58,
    height: 58,
    borderRadius: 11,
  },
  quickResolveBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restockEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  restockCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  restockDivider: {
    height: 1,
    marginLeft: 62,
  },
  restockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  restockThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  restockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  restockBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
