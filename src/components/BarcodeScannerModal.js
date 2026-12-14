import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { AppModal } from './AppModal';
import { useTheme } from '../theme/ThemeContext';

const SAMPLE_BARCODES = [
  { code: '4800016644801', label: 'Cached Milk (Offline Hit)' },
  { code: '3017620422003', label: 'Nutella (Open Food Facts)' },
  { code: '5449000000996', label: 'Coca-Cola (Open Food Facts)' },
];

/**
 * Live Camera Barcode Scanner on iOS/Android, with an interactive
 * barcode simulator & USB-scanner input on Web (for VS Code phone preview).
 */
export function BarcodeScannerModal({ visible, onClose, onScanned }) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (visible) {
      setScanned(false);
      setManualCode('');
    }
  }, [visible]);

  const handleDetected = (code) => {
    if (scanned || !code) return;
    setScanned(true);
    onScanned(String(code).trim());
    onClose();
  };

  const isWeb = Platform.OS === 'web';

  return (
    <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose} zIndex={120}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Scan Barcode</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {isWeb
                  ? 'Enter or pick a sample barcode to test auto-fill'
                  : 'Align EAN / UPC barcode inside the frame'}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          {/* Native Live Camera Viewfinder */}
          {!isWeb ? (
            !permission?.granted ? (
              <View
                style={[
                  styles.permissionBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="camera-outline" size={34} color={colors.primary} />
                <Text style={[styles.permTitle, { color: colors.text }]}>
                  Camera access needed
                </Text>
                <Text style={[styles.permDesc, { color: colors.textSecondary }]}>
                  Allow camera access to scan product barcodes automatically.
                </Text>
                <Pressable
                  onPress={requestPermission}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>
                    Enable Camera
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.cameraWrap}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  enableTorch={torch}
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
                  }}
                  onBarcodeScanned={
                    scanned ? undefined : ({ data }) => handleDetected(data)
                  }
                />
                {/* Viewfinder Frame Overlay */}
                <View style={styles.overlayFrame} pointerEvents="none">
                  <View
                    style={[styles.scanBox, { borderColor: colors.secondary }]}
                  />
                </View>

                <Pressable
                  onPress={() => setTorch((t) => !t)}
                  style={[styles.torchBtn, { backgroundColor: colors.dockBg }]}
                >
                  <Ionicons
                    name={torch ? 'flash' : 'flash-outline'}
                    size={18}
                    color={colors.dockIconActive}
                  />
                  <Text style={[styles.torchText, { color: colors.dockIconActive }]}>
                    {torch ? 'Flash On' : 'Flash'}
                  </Text>
                </Pressable>
              </View>
            )
          ) : (
            /* Web Preview / USB Barcode Scanner Fallback */
            <View style={styles.webWrap}>
              <View
                style={[
                  styles.webInputRow,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Ionicons name="barcode-outline" size={20} color={colors.primary} />
                <TextInput
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="Type or scan EAN/UPC..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.webInput, { color: colors.text }]}
                  onSubmitEditing={() => handleDetected(manualCode)}
                  autoFocus
                />
                <Pressable
                  onPress={() => handleDetected(manualCode)}
                  style={[styles.goBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="arrow-forward" size={16} color={colors.textOnPrimary} />
                </Pressable>
              </View>

              <Text style={[styles.sampleHeading, { color: colors.textSecondary }]}>
                Quick-Test Barcodes
              </Text>
              {SAMPLE_BARCODES.map((sample) => (
                <Pressable
                  key={sample.code}
                  onPress={() => handleDetected(sample.code)}
                  style={[
                    styles.sampleRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View>
                    <Text style={[styles.sampleLabel, { color: colors.text }]}>
                      {sample.label}
                    </Text>
                    <Text style={[styles.sampleCode, { color: colors.textMuted }]}>
                      {sample.code}
                    </Text>
                  </View>
                  <Ionicons name="scan-outline" size={18} color={colors.primary} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraWrap: {
    height: 290,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlayFrame: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBox: {
    width: 220,
    height: 120,
    borderRadius: 16,
    borderWidth: 3,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  torchBtn: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  torchText: {
    fontSize: 12,
    fontWeight: '600',
  },
  permissionBox: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
  },
  permTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  permDesc: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  primaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  webWrap: {
    gap: 10,
  },
  webInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  webInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  goBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleHeading: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  sampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  sampleLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  sampleCode: {
    fontSize: 11,
    marginTop: 2,
  },
});
