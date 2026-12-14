import React from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';

/**
 * Cross-platform Modal wrapper:
 * - On iOS/Android: uses React Native's native <Modal>.
 * - On Web: renders inside the PhoneFrame container (absolute fill) instead of
 *   portaling to document.body, so bottom sheets & dialogs always stay phone-sized.
 */
export function AppModal({
  visible,
  transparent = true,
  animationType = 'fade',
  onRequestClose,
  zIndex = 100,
  children,
}) {
  if (!visible) return null;

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.webOverlay, { zIndex }]} pointerEvents="auto">
        {children}
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent={transparent}
      animationType={animationType}
      onRequestClose={onRequestClose}
    >
      {children}
    </Modal>
  );
}

const styles = StyleSheet.create({
  webOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
});
