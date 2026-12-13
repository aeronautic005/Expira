import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const LEFT_TABS = [
  { key: 'dashboard', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
  { key: 'expiring', icon: 'time-outline', activeIcon: 'time', label: 'Expiring' },
];

const RIGHT_TABS = [
  { key: 'reports', icon: 'pie-chart-outline', activeIcon: 'pie-chart', label: 'Reports' },
  { key: 'settings', icon: 'settings-outline', activeIcon: 'settings', label: 'Settings' },
];

/**
 * Signature dark pill-shaped floating bottom dock with centered circular '+' FAB,
 * matching the reference design's iconic bottom navigation bar.
 */
export function FloatingNavBar({ activeTab, onSelectTab, onPressAdd }) {
  const { colors } = useTheme();

  const renderTab = (tab) => {
    const isActive = activeTab === tab.key;
    return (
      <Pressable
        key={tab.key}
        onPress={() => onSelectTab(tab.key)}
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        style={({ pressed }) => [
          styles.tabBtn,
          pressed && { opacity: 0.7 },
        ]}
      >
        <Ionicons
          name={isActive ? tab.activeIcon : tab.icon}
          size={22}
          color={isActive ? colors.dockIconActive : colors.dockIcon}
        />
        {isActive && (
          <View style={[styles.activeDot, { backgroundColor: colors.secondary }]} />
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.dock, { backgroundColor: colors.dockBg }]}>
        <View style={styles.sideGroup}>{LEFT_TABS.map(renderTab)}</View>

        <View style={styles.fabSlot} />

        <View style={styles.sideGroup}>{RIGHT_TABS.map(renderTab)}</View>
      </View>

      <Pressable
        onPress={onPressAdd}
        accessibilityRole="button"
        accessibilityLabel="Add item"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.fabBg,
            borderColor: colors.fabBorder,
          },
          pressed && { transform: [{ scale: 0.94 }] },
        ]}
      >
        <Ionicons name="add" size={28} color={colors.fabIcon} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 18,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    height: 58,
    borderRadius: 29,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 10,
  },
  sideGroup: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  fabSlot: {
    width: 64,
  },
  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
  fab: {
    position: 'absolute',
    top: -16,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 12,
  },
});
