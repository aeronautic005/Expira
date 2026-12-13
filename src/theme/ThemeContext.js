import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkColors, lightColors, radii, spacing } from './colors';

const THEME_STORAGE_KEY = '@expira/theme_preference';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  // 'system' | 'light' | 'dark'
  const [preference, setPreferenceState] = useState('light');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (mounted && (saved === 'light' || saved === 'dark' || saved === 'system')) {
          setPreferenceState(saved);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setPreference = async (nextPref) => {
    setPreferenceState(nextPref);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextPref);
    } catch {
      // Ignore storage write error
    }
  };

  const resolvedMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => ({
      preference,
      setPreference,
      isDark: resolvedMode === 'dark',
      colors: resolvedMode === 'dark' ? darkColors : lightColors,
      spacing,
      radii,
      loaded,
    }),
    [preference, resolvedMode, loaded]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
