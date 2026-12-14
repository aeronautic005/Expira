import React, { useState } from 'react';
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
import { AppModal } from './AppModal';
import { useTheme } from '../theme/ThemeContext';
import { typeScale } from '../theme/typography';
import { STUDIO_ZONE_PRESETS } from '../assets/media';
import { pickProductPhoto, takeProductPhoto } from '../utils/photoPicker';

const QUICK_ZONE_SUGGESTIONS = [
  { name: 'Medicine', mode: 'icon', icon: 'medkit-outline' },
  { name: 'Coffee Bar', mode: 'icon', icon: 'cafe-outline' },
  { name: 'Snacks', mode: 'studio', studioKey: 'studio:loc-pantry' },
  { name: 'Spices', mode: 'studio', studioKey: 'studio:loc-other' },
  { name: 'Stockroom', mode: 'icon', icon: 'storefront-outline' },
];

const LABELED_ICONS = [
  { icon: 'medkit-outline', label: 'Medicine' },
  { icon: 'cafe-outline', label: 'Coffee' },
  { icon: 'leaf-outline', label: 'Produce' },
  { icon: 'storefront-outline', label: 'Stockroom' },
  { icon: 'snow-outline', label: 'Chilled' },
  { icon: 'ice-cream-outline', label: 'Frozen' },
  { icon: 'wine-outline', label: 'Drinks' },
  { icon: 'cube-outline', label: 'General' },
];

export function AddLocationModal({ visible, onClose, onSave }) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [coverMode, setCoverMode] = useState('studio'); // 'photo' | 'studio' | 'icon'
  const [customPhotoUri, setCustomPhotoUri] = useState(null);
  const [studioKey, setStudioKey] = useState('studio:loc-pantry');
  const [iconName, setIconName] = useState('cube-outline');

  const reset = () => {
    setName('');
    setCoverMode('studio');
    setCustomPhotoUri(null);
    setStudioKey('studio:loc-pantry');
    setIconName('cube-outline');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleApplySuggestion = (s) => {
    setName(s.name);
    if (s.mode === 'icon') {
      setCoverMode('icon');
      setIconName(s.icon);
    } else if (s.mode === 'studio') {
      setCoverMode('studio');
      setStudioKey(s.studioKey);
    }
  };

  const handleUploadPhoto = async () => {
    const res = await pickProductPhoto();
    if (res.uri) {
      setCustomPhotoUri(res.uri);
      setCoverMode('photo');
    }
  };

  const handleTakePhoto = async () => {
    const res = await takeProductPhoto();
    if (res.uri) {
      setCustomPhotoUri(res.uri);
      setCoverMode('photo');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    let imagePath = null;
    if (coverMode === 'photo' && customPhotoUri) {
      imagePath = customPhotoUri;
    } else if (coverMode === 'studio') {
      imagePath = studioKey;
    } else {
      imagePath = `icon:${iconName}`;
    }

    await onSave({
      name: name.trim(),
      icon_name: iconName,
      image_path: imagePath,
    });
    reset();
    onClose();
  };

  const activeStudioPreset =
    STUDIO_ZONE_PRESETS.find((p) => p.key === studioKey) || STUDIO_ZONE_PRESETS[0];

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      zIndex={110}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.dragHandleWrap}>
            <View style={[styles.dragHandle, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={styles.headerRow}>
            <View>
              <Text style={[typeScale.eyebrow, { color: colors.primary, marginBottom: 2 }]}>
                Storage Zone
              </Text>
              <Text style={[typeScale.heroTitle, { color: colors.text }]}>
                Create a new zone
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Live Circular Tile Preview */}
            <View style={styles.previewRow}>
              <View
                style={[
                  styles.previewCircle,
                  { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                ]}
              >
                {coverMode === 'photo' && customPhotoUri ? (
                  <Image source={{ uri: customPhotoUri }} style={styles.previewPhoto} />
                ) : coverMode === 'studio' ? (
                  <Image source={activeStudioPreset.source} style={styles.previewPhoto} />
                ) : (
                  <View
                    style={[
                      styles.previewIconCircle,
                      { backgroundColor: colors.surfaceAccent },
                    ]}
                  >
                    <Ionicons name={iconName} size={26} color={colors.primary} />
                  </View>
                )}
              </View>
              <Text style={[typeScale.zoneTitle, { color: colors.text, marginTop: 6 }]}>
                {name.trim() || 'Zone Preview'}
              </Text>
              <Text style={[typeScale.meta, { color: colors.textMuted }]}>0 items</Text>
            </View>

            {/* Zone Name Input */}
            <Text style={[typeScale.eyebrow, { color: colors.textSecondary, marginBottom: 6 }]}>
              Zone Name
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Medicine Cabinet, Coffee Bar, Cones"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                },
                Platform.OS === 'web' && { outlineStyle: 'none' },
              ]}
            />

            {/* One-Tap Quick Suggestions */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionsScroll}
            >
              {QUICK_ZONE_SUGGESTIONS.map((s) => (
                <Pressable
                  key={s.name}
                  onPress={() => handleApplySuggestion(s)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.suggestionText, { color: colors.textSecondary }]}>
                    {s.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Cover Style Mode Selector */}
            <Text
              style={[
                typeScale.eyebrow,
                { color: colors.textSecondary, marginTop: 14, marginBottom: 8 },
              ]}
            >
              Cover Style
            </Text>
            <View
              style={[
                styles.modeBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {[
                { key: 'studio', label: 'Studio Photo' },
                { key: 'photo', label: 'My Photo' },
                { key: 'icon', label: 'Minimal Icon' },
              ].map((tab) => {
                const active = coverMode === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setCoverMode(tab.key)}
                    style={[
                      styles.modeTab,
                      active && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeTabText,
                        { color: active ? colors.textOnPrimary : colors.textSecondary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Mode Content */}
            {coverMode === 'studio' && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.studioRow}
              >
                {STUDIO_ZONE_PRESETS.map((preset) => {
                  const selected = studioKey === preset.key;
                  return (
                    <Pressable
                      key={preset.key}
                      onPress={() => setStudioKey(preset.key)}
                      style={styles.studioOption}
                    >
                      <View
                        style={[
                          styles.studioThumbWrap,
                          {
                            borderColor: selected ? colors.primary : colors.border,
                            borderWidth: selected ? 2.5 : 1,
                          },
                        ]}
                      >
                        <Image source={preset.source} style={styles.studioThumb} />
                      </View>
                      <Text
                        style={[
                          styles.studioLabel,
                          {
                            color: selected ? colors.primary : colors.textSecondary,
                            fontWeight: selected ? '700' : '500',
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {coverMode === 'photo' && (
              <View style={styles.photoUploadRow}>
                <Pressable
                  onPress={handleUploadPhoto}
                  style={[
                    styles.uploadBtn,
                    { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                  ]}
                >
                  <Ionicons name="images-outline" size={18} color={colors.primary} />
                  <Text style={[styles.uploadBtnText, { color: colors.text }]}>
                    {customPhotoUri ? 'Change Photo' : 'Choose from Gallery'}
                  </Text>
                </Pressable>

                {Platform.OS !== 'web' && (
                  <Pressable
                    onPress={handleTakePhoto}
                    style={[
                      styles.uploadBtn,
                      { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                    ]}
                  >
                    <Ionicons name="camera-outline" size={18} color={colors.primary} />
                    <Text style={[styles.uploadBtnText, { color: colors.text }]}>
                      Take Photo
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {coverMode === 'icon' && (
              <View style={styles.iconGrid}>
                {LABELED_ICONS.map((entry) => {
                  const selected = iconName === entry.icon;
                  return (
                    <Pressable
                      key={entry.icon}
                      onPress={() => setIconName(entry.icon)}
                      style={[
                        styles.iconPill,
                        {
                          backgroundColor: selected ? colors.primary : colors.surface,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={entry.icon}
                        size={16}
                        color={selected ? colors.textOnPrimary : colors.text}
                      />
                      <Text
                        style={[
                          styles.iconPillLabel,
                          { color: selected ? colors.textOnPrimary : colors.textSecondary },
                        ]}
                      >
                        {entry.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Primary Save CTA */}
            <Pressable
              onPress={handleSave}
              disabled={!name.trim()}
              style={[
                styles.saveBtn,
                { backgroundColor: name.trim() ? colors.primary : colors.border },
              ]}
            >
              <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
                Add Storage Zone
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  dragHandleWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    opacity: 0.7,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRow: {
    alignItems: 'center',
    marginBottom: 16,
  },
  previewCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    padding: 3,
    overflow: 'hidden',
  },
  previewPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 33,
  },
  previewIconCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 10,
  },
  suggestionsScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  suggestionChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  modeBar: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    marginBottom: 14,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeTabText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  studioRow: {
    gap: 12,
    paddingBottom: 6,
  },
  studioOption: {
    alignItems: 'center',
    width: 60,
  },
  studioThumbWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    padding: 2,
    marginBottom: 4,
  },
  studioThumb: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
  },
  studioLabel: {
    fontSize: 11,
  },
  photoUploadRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  iconPillLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
});
