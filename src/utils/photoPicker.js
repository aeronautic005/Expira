import * as ImagePicker from 'expo-image-picker';

/**
 * Picks a product photo from the device library (or browser file chooser on web).
 * Returns the image URI string, or null if cancelled/denied.
 */
export async function pickProductPhoto() {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { uri: null, error: 'Photo library permission was denied.' };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return { uri: null, error: null };
    }

    return { uri: result.assets[0].uri, error: null };
  } catch (err) {
    return { uri: null, error: err?.message || 'Unable to open photo picker.' };
  }
}

/**
 * Captures a product photo directly with the camera (mobile).
 */
export async function takeProductPhoto() {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { uri: null, error: 'Camera permission was denied.' };
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return { uri: null, error: null };
    }

    return { uri: result.assets[0].uri, error: null };
  } catch (err) {
    return { uri: null, error: err?.message || 'Unable to open camera.' };
  }
}
