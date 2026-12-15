import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const LEFT_TABS = [
  { key: 'dashboard', icon: 'home-outline', activeIcon: 'home', label: 'HOME' },
  { key: 'expiring', icon: 'time-outline', activeIcon: 'time', label: 'WATCHLIST' },
];

const RIGHT_TABS = [
  { key: 'reports', icon: 'bar-chart-outline', activeIcon: 'bar-chart', label: 'REPORTS' },
  { key: 'settings', icon: 'person-outline', activeIcon: 'person', label: 'PROFILE' },
];

/**
 * Full-width deep forest-olive bottom navigation bar matching the MOYA reference,
 * with tracked micro-labels and a clean centered '+' quick-add button.
 */
export function FloatingNavBar({ activeTab, onSelectTab, onPressAdd }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad =
    Platform.OS === 'web'
      ? 'calc(8px + env(safe-area-inset-bottom, 0px))'
      : Math.max(8, insets.bottom);

  const renderTab = (tab) => {
    const isActive = activeTab === tab.key;
    const tint = isActive ? colors.dockIconActive : colors.dockIcon;
    return (
      <Pressable
        key={tab.key}
        onPress={() => onSelectTab(tab.key)}
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        style={({ pressed }) => [styles.tabBtn, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name={isActive ? tab.activeIcon : tab.icon} size={20} color={tint} />
        <Text style={[styles.tabLabel, { color: tint, fontWeight: isActive ? '700' : '500' }]}>
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { backgroundColor: colors.dockBg, paddingBottom: bottomPad }]}>
      {LEFT_TABS.map(renderTab)}

      <View style={styles.addSlot}>
        <Pressable
          onPress={onPressAdd}
          accessibilityRole="button"
          accessibilityLabel="Add item"
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: colors.dockBg,
              borderColor: colors.background,
            },
            pressed && { transform: [{ scale: 0.93 }] },
          ]}
        >
          <Ionicons name="add" size={26} color={colors.fabIcon} />
        </Pressable>
      </View>

      {RIGHT_TABS.map(renderTab)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingTop: 10,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: 'visible',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 9,
    letterSpacing: 0.9,
  },
  addSlot: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    marginTop: -30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
});
