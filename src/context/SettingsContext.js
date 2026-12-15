import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = '@expira/user_settings_v1';

export const CURRENCY_OPTIONS = [
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'PHP', symbol: '₱', label: 'Philippine Peso (₱)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)' },
];

export const DATE_FORMAT_OPTIONS = [
  { id: 'MMM DD, YYYY', example: 'Dec 13, 2026' },
  { id: 'DD/MM/YYYY', example: '13/12/2026' },
  { id: 'YYYY-MM-DD', example: '2026-12-13' },
];

export const DIGEST_HOUR_OPTIONS = [
  { hour: 8, label: '8:00 AM' },
  { hour: 9, label: '9:00 AM' },
  { hour: 12, label: '12:00 PM' },
  { hour: 18, label: '6:00 PM' },
  { hour: 20, label: '8:00 PM' },
];

const DEFAULT_SETTINGS = {
  currencySymbol: '$',
  currencyCode: 'USD',
  dateFormat: 'MMM DD, YYYY',
  defaultAlertDays: 7,
  defaultLocationId: 'loc-pantry',
  notificationsEnabled: true,
  dailyDigestEnabled: true,
  dailyDigestHour: 9,
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        if (mounted && raw) {
          setSettings((prev) => ({ ...prev, ...JSON.parse(raw) }));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = async (patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const formatMoney = (amount) => {
    const num = Number(amount) || 0;
    return `${settings.currencySymbol}${num.toFixed(2)}`;
  };

  const value = useMemo(
    () => ({
      settings,
      updateSettings,
      formatMoney,
    }),
    [settings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
