import React, { useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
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
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { useSettings } from '../context/SettingsContext';
import { BrandHeader } from '../components/BrandHeader';
import { BotanicalWatermark } from '../components/BotanicalWatermark';
import { StatusBadge } from '../components/StatusBadge';
import { AddLocationModal } from '../components/AddLocationModal';
import {
  getItemImageSource,
  getZoneImageSource,
  HERO_PANTRY_IMAGE,
} from '../assets/media';
import { EXPIRY_STATUS, formatDisplayDate, formatRelativeExpiry } from '../utils/expiry';

const SERIF = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, Times New Roman, serif',
});

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardScreen({
  onOpenLocation,
  onOpenExpiring,
  onOpenReports,
  onSelectItem,
}) {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { locations, items, summary, addLocation } = useInventory();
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

  const alertHeadline =
    summary.expired > 0 || summary.expiringSoon > 0
      ? `${summary.expired} EXPIRED · ${summary.expiringSoon} EXPIRING SOON`
      : `${summary.total} FRESH ITEMS IN STOCK`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandHeader onOpenWatchlist={onOpenExpiring} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Personal Greeting */}
        <View style={styles.greetingBlock}>
          <Text style={[styles.greetingTitle, { color: colors.text, fontFamily: SERIF }]}>
            {getTimeGreeting()}, {user?.name || 'My Pantry'}.
          </Text>
          <Text style={[styles.greetingSub, { color: colors.textSecondary }]}>
            Keep your shelves fresh and mindful today.
          </Text>
        </View>

        {/* MOYA-Style Photographic Hero Banner Card */}
        <Pressable
          onPress={onOpenExpiring}
          style={({ pressed }) => [
            styles.heroCard,
            { borderColor: colors.border },
            pressed && { opacity: 0.95 },
          ]}
        >
          <ImageBackground
            source={HERO_PANTRY_IMAGE}
            style={styles.heroBg}
            imageStyle={styles.heroImg}
            resizeMode="cover"
          >
            {/* Soft scrim on left side so editorial typography is always crisp */}
            <View
              style={[
                styles.heroOverlay,
                {
                  backgroundColor: isDark
                    ? 'rgba(22, 25, 19, 0.72)'
                    : 'rgba(235, 227, 214, 0.76)',
                },
              ]}
            >
              <Text style={[styles.heroTitle, { color: colors.text, fontFamily: SERIF }]}>
                PANTRY{'\n'}FRESHNESS
              </Text>
              <Text style={[styles.heroMeta, { color: colors.textSecondary }]}>
                {alertHeadline}
              </Text>

              <View style={[styles.heroPillBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.heroPillText, { color: colors.textOnPrimary }]}>
                  REVIEW NOW
                </Text>
              </View>
            </View>
          </ImageBackground>
        </Pressable>

        {/* Circular Photographic Storage Zones Row ("EXPLORE STORAGE ZONES") */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionHeading, { color: colors.text }]}>
            EXPLORE STORAGE ZONES
          </Text>
          <Pressable onPress={() => setShowAddZone(true)}>
            <Text style={[styles.sectionAction, { color: colors.textSecondary }]}>
              + ADD ZONE
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.zonesScroll}
        >
          {locations.map((loc) => {
            const stat = locationStats[loc.id] || { total: 0, expired: 0, soon: 0 };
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
                  <Image
                    source={getZoneImageSource(loc)}
                    style={styles.circlePhoto}
                    resizeMode="cover"
                  />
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
                  style={[styles.zoneLabel, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {loc.name.toUpperCase()}
                </Text>
                <Text style={[styles.zoneCount, { color: colors.textMuted }]}>
                  {stat.total} {stat.total === 1 ? 'item' : 'items'}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Minimalist Global Search Bar */}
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
            placeholder="Search across all storage zones..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {Boolean(query) && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Search Results OR Editorial Insight Card + Quick Snapshot */}
        {query.trim().length > 0 ? (
          <View style={styles.resultsBlock}>
            <Text style={[styles.sectionHeading, { color: colors.text, marginBottom: 10 }]}>
              MATCHING ITEMS ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  Nothing found for "{query.trim()}"
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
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
                    <Text style={[styles.resultName, { color: colors.text }]}>
                      {item.product?.name}
                    </Text>
                    <Text style={[styles.resultMeta, { color: colors.textSecondary }]}>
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
            {/* MOYA-Style Editorial Bottom Banner ("TRACK MINDFULLY. WASTE LESS.") */}
            <Pressable
              onPress={onOpenReports}
              style={({ pressed }) => [
                styles.editorialCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.9 },
              ]}
            >
              <View style={styles.editorialIconBox}>
                <BotanicalWatermark
                  color={colors.primary}
                  opacity={0.45}
                  size={56}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.editorialTitle,
                    { color: colors.text, fontFamily: SERIF },
                  ]}
                >
                  TRACK MINDFULLY.{'\n'}WASTE LESS.
                </Text>
                <Text style={[styles.editorialLink, { color: colors.textSecondary }]}>
                  DISCOVER INSIGHTS &amp; REPORTS
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Quick Freshness Metrics Strip */}
            <View
              style={[
                styles.kpiStrip,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiVal, { color: colors.statusExpired }]}>
                  {summary.expired}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                  EXPIRED
                </Text>
              </View>
              <View style={[styles.kpiSep, { backgroundColor: colors.border }]} />
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiVal, { color: colors.statusSoon }]}>
                  {summary.expiringSoon}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                  SOON
                </Text>
              </View>
              <View style={[styles.kpiSep, { backgroundColor: colors.border }]} />
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiVal, { color: colors.statusValid }]}>
                  {summary.valid}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                  FRESH
                </Text>
              </View>
            </View>
          </>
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 92,
  },
  greetingBlock: {
    marginBottom: 14,
  },
  greetingTitle: {
    fontSize: 19,
    fontWeight: '400',
  },
  greetingSub: {
    fontSize: 12,
    marginTop: 3,
  },
  heroCard: {
    height: 158,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 20,
  },
  heroBg: {
    flex: 1,
    justifyContent: 'center',
  },
  heroImg: {
    borderRadius: 16,
  },
  heroOverlay: {
    width: '62%',
    height: '100%',
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 1.2,
  },
  heroMeta: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 5,
    marginBottom: 12,
  },
  heroPillBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heroPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  sectionAction: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
  zonesScroll: {
    paddingBottom: 6,
    gap: 14,
    marginBottom: 16,
  },
  zoneCircleItem: {
    width: 78,
    alignItems: 'center',
  },
  circleFrame: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1.2,
    padding: 3,
    position: 'relative',
    marginBottom: 7,
  },
  circlePhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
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
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  zoneCount: {
    fontSize: 10,
    marginTop: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  editorialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  editorialIconBox: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorialTitle: {
    fontSize: 14,
    lineHeight: 19,
    letterSpacing: 0.8,
  },
  editorialLink: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 1.1,
    marginTop: 5,
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
  },
  kpiCell: {
    flex: 1,
    alignItems: 'center',
  },
  kpiVal: {
    fontSize: 18,
    fontWeight: '700',
  },
  kpiLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 1,
    marginTop: 2,
  },
  kpiSep: {
    width: 1,
    height: 26,
  },
  resultsBlock: {
    marginTop: 2,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
  resultThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  resultName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  resultMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyCard: {
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});
