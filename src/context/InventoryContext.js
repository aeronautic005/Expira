import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearItemLogs,
  createLocation,
  createProductAndItem,
  deleteInventoryItem,
  deleteLocation as dbDeleteLocation,
  initDatabase,
  loadAllData,
  resetLocalDatabase,
  resolveAndRemoveItem,
  updateInventoryItemAndProduct,
  updateInventoryItemQuantity,
} from '../services/database';
import { syncWithCloud } from '../services/sync';
import { rescheduleExpirationNotifications } from '../services/notifications';
import { EXPIRY_STATUS, getExpiryStatus } from '../utils/expiry';
import { useAuth } from './AuthContext';
import { useSettings } from './SettingsContext';

const InventoryContext = createContext(null);

export function InventoryProvider({ children }) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [ready, setReady] = useState(false);
  const [syncState, setSyncState] = useState({ status: 'idle', lastSyncedAt: null });

  const refresh = useCallback(async () => {
    await initDatabase();
    const data = await loadAllData();
    setLocations(data.locations);
    setProducts(data.products);
    setItems(data.items);
    setLogs(data.logs);
    setReady(true);
  }, []);

  useEffect(() => {
    refresh().catch((err) => {
      console.warn('Database init error:', err);
      setReady(true);
    });
  }, [refresh]);

  const triggerSync = useCallback(async () => {
    if (!user || user.isGuest) {
      setSyncState({ status: 'local_only', lastSyncedAt: null });
      return;
    }
    try {
      setSyncState((prev) => ({ ...prev, status: 'syncing' }));
      const res = await syncWithCloud(user);
      if (res.pulled > 0) {
        await refresh();
      }
      setSyncState({
        status: res.status,
        lastSyncedAt: res.syncedAt || new Date().toISOString(),
      });
    } catch {
      setSyncState((prev) => ({ ...prev, status: 'offline' }));
    }
  }, [user, refresh]);

  useEffect(() => {
    if (ready && user) {
      triggerSync();
    }
  }, [ready, user, triggerSync]);

  const productsById = useMemo(() => {
    const map = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const locationsById = useMemo(() => {
    const map = {};
    for (const l of locations) map[l.id] = l;
    return map;
  }, [locations]);

  // Enrich each active inventory batch with product metadata, location info, and dynamic expiry status
  const enrichedItems = useMemo(() => {
    return items.map((item) => {
      const product = productsById[item.product_id] || { name: 'Unnamed Item' };
      const location = locationsById[item.location_id] || { name: 'Other', icon_name: 'cube-outline' };
      const status = getExpiryStatus(item.expiry_date, item.alert_days_before);
      return {
        ...item,
        product,
        location,
        status,
      };
    });
  }, [items, productsById, locationsById]);

  // Enrich logs with product metadata for Recent Activity history
  const enrichedLogs = useMemo(() => {
    return logs.map((entry) => ({
      ...entry,
      product: productsById[entry.product_id] || { name: 'Pantry Item' },
    }));
  }, [logs, productsById]);

  // Automatically reschedule local notifications when inventory or reminder settings change
  useEffect(() => {
    if (!ready) return;
    rescheduleExpirationNotifications(enrichedItems, settings).catch(() => {});
  }, [
    ready,
    enrichedItems,
    settings.notificationsEnabled,
    settings.dailyDigestEnabled,
    settings.dailyDigestHour,
    settings.defaultAlertDays,
  ]);

  const summary = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    let valid = 0;
    for (const item of enrichedItems) {
      if (item.status === EXPIRY_STATUS.EXPIRED) expired += 1;
      else if (item.status === EXPIRY_STATUS.EXPIRING_SOON) expiringSoon += 1;
      else valid += 1;
    }
    return {
      total: enrichedItems.length,
      expired,
      expiringSoon,
      valid,
    };
  }, [enrichedItems]);

  const addLocation = async (payload) => {
    const created = await createLocation(payload);
    await refresh();
    triggerSync();
    return created;
  };

  const deleteLocation = async (locationId) => {
    const ok = await dbDeleteLocation(locationId);
    if (ok) {
      await refresh();
      triggerSync();
    }
    return ok;
  };

  const addItem = async (payload) => {
    const created = await createProductAndItem(payload);
    await refresh();
    triggerSync();
    return created;
  };

  const adjustQuantity = async (itemId, delta) => {
    const target = items.find((i) => i.id === itemId);
    if (!target) return null;
    const nextQty = target.quantity + delta;
    if (nextQty <= 0) {
      // Return signal so UI prompts Consumed vs Discarded
      return { depleted: true, item: enrichedItems.find((i) => i.id === itemId) };
    }
    await updateInventoryItemQuantity(itemId, nextQty);
    await refresh();
    triggerSync();
    return { depleted: false };
  };

  const resolveItem = async (item, action) => {
    await resolveAndRemoveItem({ item, action });
    await refresh();
    triggerSync();
  };

  const updateItem = async (payload) => {
    await updateInventoryItemAndProduct(payload);
    await refresh();
    triggerSync();
  };

  const deleteItem = async (itemId) => {
    await deleteInventoryItem(itemId);
    await refresh();
    triggerSync();
  };

  const clearHistory = async () => {
    await clearItemLogs();
    await refresh();
  };

  const resetAllData = async () => {
    await resetLocalDatabase();
    await refresh();
  };

  const value = useMemo(
    () => ({
      ready,
      locations,
      products,
      items: enrichedItems,
      logs: enrichedLogs,
      summary,
      syncState,
      refresh,
      triggerSync,
      addLocation,
      deleteLocation,
      addItem,
      adjustQuantity,
      resolveItem,
      updateItem,
      deleteItem,
      clearHistory,
      resetAllData,
    }),
    [ready, locations, products, enrichedItems, logs, summary, syncState, refresh, triggerSync]
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used inside InventoryProvider');
  return ctx;
}
