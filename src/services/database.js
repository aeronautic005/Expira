import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId } from '../utils/id';
import { addDaysToDate } from '../utils/expiry';

const WEB_DB_KEY = '@expira/local_db_v1';

export const DEFAULT_LOCATIONS = [
  { id: 'loc-pantry', name: 'Pantry', icon_name: 'basket-outline', sort_order: 0 },
  { id: 'loc-fridge', name: 'Fridge', icon_name: 'snow-outline', sort_order: 1 },
  { id: 'loc-freezer', name: 'Freezer', icon_name: 'ice-cream-outline', sort_order: 2 },
  { id: 'loc-cellar', name: 'Cellar', icon_name: 'wine-outline', sort_order: 3 },
  { id: 'loc-other', name: 'Other', icon_name: 'cube-outline', sort_order: 4 },
];

// Starter sample items seeded only on a brand-new install so the user immediately sees
// how Expira's status badges and expiry dashboard look.
function createStarterSeed() {
  const nowIso = new Date().toISOString();
  const locations = DEFAULT_LOCATIONS.map((loc) => ({
    ...loc,
    updated_at: nowIso,
    deleted_at: null,
    sync_status: 'pending',
  }));

  const products = [
    {
      id: 'prod-milk',
      barcode: '4800016644801',
      name: 'Fresh Whole Milk',
      brand: 'Meadow Farm',
      category: 'Dairy',
      image_path: null,
      default_shelf_life_days: 7,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
    {
      id: 'prod-oats',
      barcode: '0030000010402',
      name: 'Rolled Oats',
      brand: 'Harvest Mill',
      category: 'Grains',
      image_path: null,
      default_shelf_life_days: 180,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
    {
      id: 'prod-yogurt',
      barcode: null,
      name: 'Greek Yogurt',
      brand: 'Artisan Creamery',
      category: 'Dairy',
      image_path: null,
      default_shelf_life_days: 10,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
  ];

  const inventory_items = [
    {
      id: 'item-1',
      product_id: 'prod-yogurt',
      location_id: 'loc-fridge',
      quantity: 1,
      unit: 'tub',
      expiry_date: addDaysToDate(-1), // Expired yesterday
      alert_days_before: 7,
      unit_price: 4.5,
      added_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
    {
      id: 'item-2',
      product_id: 'prod-milk',
      location_id: 'loc-fridge',
      quantity: 2,
      unit: 'cartons',
      expiry_date: addDaysToDate(3), // Expiring soon
      alert_days_before: 7,
      unit_price: 3.25,
      added_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
    {
      id: 'item-3',
      product_id: 'prod-oats',
      location_id: 'loc-pantry',
      quantity: 1,
      unit: 'bag',
      expiry_date: addDaysToDate(45), // Valid
      alert_days_before: 7,
      unit_price: 5.0,
      added_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    },
  ];

  return {
    storage_locations: locations,
    products,
    inventory_items,
    item_logs: [],
  };
}

let sqliteDb = null;

async function getSqliteDb() {
  if (sqliteDb) return sqliteDb;
  const SQLite = require('expo-sqlite');
  sqliteDb = await SQLite.openDatabaseAsync('expira.db');
  await sqliteDb.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS storage_locations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      image_path TEXT,
      sort_order INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending'
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      barcode TEXT UNIQUE,
      name TEXT NOT NULL,
      brand TEXT,
      category TEXT,
      image_path TEXT,
      default_shelf_life_days INTEGER,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending'
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id),
      location_id TEXT NOT NULL REFERENCES storage_locations(id),
      quantity INTEGER NOT NULL DEFAULT 1,
      unit TEXT DEFAULT 'pcs',
      expiry_date TEXT NOT NULL,
      alert_days_before INTEGER DEFAULT 7,
      unit_price REAL DEFAULT 0.0,
      added_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending'
    );

    CREATE TABLE IF NOT EXISTS item_logs (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id),
      action TEXT CHECK(action IN ('CONSUMED', 'DISCARDED')) NOT NULL,
      quantity INTEGER NOT NULL,
      estimated_value REAL DEFAULT 0.0,
      logged_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      sync_status TEXT DEFAULT 'pending'
    );
  `);
  return sqliteDb;
}

// --- Web Store Helpers (mirrors the exact SQLite tables for VS Code Web Preview) ---
async function readWebStore() {
  const raw = await AsyncStorage.getItem(WEB_DB_KEY);
  if (!raw) {
    const seed = createStarterSeed();
    await AsyncStorage.setItem(WEB_DB_KEY, JSON.stringify(seed));
    return seed;
  }
  return JSON.parse(raw);
}

async function writeWebStore(store) {
  await AsyncStorage.setItem(WEB_DB_KEY, JSON.stringify(store));
}

// --- Unified Cross-Platform Repository API ---

export async function initDatabase() {
  if (Platform.OS === 'web') {
    await readWebStore();
    return;
  }

  const db = await getSqliteDb();
  const existing = await db.getFirstAsync('SELECT COUNT(*) as count FROM storage_locations');
  if (!existing || existing.count === 0) {
    const seed = createStarterSeed();
    for (const loc of seed.storage_locations) {
      await db.runAsync(
        `INSERT OR IGNORE INTO storage_locations (id, name, icon_name, sort_order, updated_at, deleted_at, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [loc.id, loc.name, loc.icon_name, loc.sort_order, loc.updated_at, loc.deleted_at, loc.sync_status]
      );
    }
    for (const prod of seed.products) {
      await db.runAsync(
        `INSERT OR IGNORE INTO products (id, barcode, name, brand, category, image_path, default_shelf_life_days, updated_at, deleted_at, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prod.id,
          prod.barcode,
          prod.name,
          prod.brand,
          prod.category,
          prod.image_path,
          prod.default_shelf_life_days,
          prod.updated_at,
          prod.deleted_at,
          prod.sync_status,
        ]
      );
    }
    for (const item of seed.inventory_items) {
      await db.runAsync(
        `INSERT OR IGNORE INTO inventory_items (id, product_id, location_id, quantity, unit, expiry_date, alert_days_before, unit_price, added_at, updated_at, deleted_at, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.product_id,
          item.location_id,
          item.quantity,
          item.unit,
          item.expiry_date,
          item.alert_days_before,
          item.unit_price,
          item.added_at,
          item.updated_at,
          item.deleted_at,
          item.sync_status,
        ]
      );
    }
  }
}

export async function loadAllData() {
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    return {
      locations: store.storage_locations
        .filter((l) => !l.deleted_at)
        .sort((a, b) => a.sort_order - b.sort_order),
      products: store.products.filter((p) => !p.deleted_at),
      items: store.inventory_items
        .filter((i) => !i.deleted_at)
        .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date)),
      logs: store.item_logs.sort((a, b) => b.logged_at.localeCompare(a.logged_at)),
    };
  }

  const db = await getSqliteDb();
  const locations = await db.getAllAsync(
    'SELECT * FROM storage_locations WHERE deleted_at IS NULL ORDER BY sort_order ASC, name ASC'
  );
  const products = await db.getAllAsync(
    'SELECT * FROM products WHERE deleted_at IS NULL ORDER BY name ASC'
  );
  const items = await db.getAllAsync(
    'SELECT * FROM inventory_items WHERE deleted_at IS NULL ORDER BY expiry_date ASC'
  );
  const logs = await db.getAllAsync(
    'SELECT * FROM item_logs ORDER BY logged_at DESC'
  );
  return { locations, products, items, logs };
}

export async function createLocation({ name, icon_name = 'cube-outline', image_path = null }) {
  const nowIso = new Date().toISOString();
  const id = `loc-${generateId()}`;

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    const sort_order = store.storage_locations.length;
    const record = {
      id,
      name: name.trim(),
      icon_name,
      image_path,
      sort_order,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    };
    store.storage_locations.push(record);
    await writeWebStore(store);
    return record;
  }

  const db = await getSqliteDb();
  try {
    await db.execAsync('ALTER TABLE storage_locations ADD COLUMN image_path TEXT;');
  } catch {
    // Column already exists
  }
  const row = await db.getFirstAsync('SELECT MAX(sort_order) as maxOrder FROM storage_locations');
  const sort_order = (row?.maxOrder ?? -1) + 1;
  const record = {
    id,
    name: name.trim(),
    icon_name,
    image_path,
    sort_order,
    updated_at: nowIso,
    deleted_at: null,
    sync_status: 'pending',
  };
  await db.runAsync(
    `INSERT INTO storage_locations (id, name, icon_name, image_path, sort_order, updated_at, deleted_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [record.id, record.name, record.icon_name, record.image_path, record.sort_order, record.updated_at, null, 'pending']
  );
  return record;
}

export async function deleteLocation(locationId) {
  if (!locationId || locationId === 'loc-other') return false;
  const nowIso = new Date().toISOString();

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    // Reassign any active items in this zone safely to 'Other'
    store.inventory_items.forEach((item) => {
      if (item.location_id === locationId && !item.deleted_at) {
        item.location_id = 'loc-other';
        item.updated_at = nowIso;
        item.sync_status = 'pending';
      }
    });
    const target = store.storage_locations.find((l) => l.id === locationId);
    if (target) {
      target.deleted_at = nowIso;
      target.updated_at = nowIso;
      target.sync_status = 'pending';
    }
    await writeWebStore(store);
    return true;
  }

  const db = await getSqliteDb();
  await db.runAsync(
    `UPDATE inventory_items
     SET location_id = 'loc-other', updated_at = ?, sync_status = 'pending'
     WHERE location_id = ? AND deleted_at IS NULL`,
    [nowIso, locationId]
  );
  await db.runAsync(
    `UPDATE storage_locations
     SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
     WHERE id = ?`,
    [nowIso, nowIso, locationId]
  );
  return true;
}

export async function createProductAndItem({
  name,
  brand = '',
  barcode = null,
  category = '',
  image_path = null,
  location_id,
  quantity = 1,
  unit = 'pcs',
  expiry_date,
  alert_days_before = 7,
  unit_price = 0,
}) {
  const nowIso = new Date().toISOString();
  const cleanBarcode = barcode && barcode.trim() ? barcode.trim() : null;
  const cleanName = name.trim();
  const cleanBrand = brand ? brand.trim() : null;

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    let product = cleanBarcode
      ? store.products.find((p) => p.barcode === cleanBarcode && !p.deleted_at)
      : null;

    if (!product) {
      product = {
        id: `prod-${generateId()}`,
        barcode: cleanBarcode,
        name: cleanName,
        brand: cleanBrand,
        category: category || null,
        image_path,
        default_shelf_life_days: null,
        updated_at: nowIso,
        deleted_at: null,
        sync_status: 'pending',
      };
      store.products.push(product);
    }

    const item = {
      id: `item-${generateId()}`,
      product_id: product.id,
      location_id,
      quantity: Math.max(1, Number(quantity) || 1),
      unit: unit || 'pcs',
      expiry_date,
      alert_days_before: Number(alert_days_before) || 7,
      unit_price: Number(unit_price) || 0,
      added_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    };
    store.inventory_items.push(item);
    await writeWebStore(store);
    return { product, item };
  }

  const db = await getSqliteDb();
  let product = null;
  if (cleanBarcode) {
    product = await db.getFirstAsync(
      'SELECT * FROM products WHERE barcode = ? AND deleted_at IS NULL',
      [cleanBarcode]
    );
  }
  if (!product) {
    product = {
      id: `prod-${generateId()}`,
      barcode: cleanBarcode,
      name: cleanName,
      brand: cleanBrand,
      category: category || null,
      image_path,
      default_shelf_life_days: null,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    };
    await db.runAsync(
      `INSERT INTO products (id, barcode, name, brand, category, image_path, default_shelf_life_days, updated_at, deleted_at, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        product.barcode,
        product.name,
        product.brand,
        product.category,
        product.image_path,
        product.default_shelf_life_days,
        product.updated_at,
        null,
        'pending',
      ]
    );
  }

  const item = {
    id: `item-${generateId()}`,
    product_id: product.id,
    location_id,
    quantity: Math.max(1, Number(quantity) || 1),
    unit: unit || 'pcs',
    expiry_date,
    alert_days_before: Number(alert_days_before) || 7,
    unit_price: Number(unit_price) || 0,
    added_at: nowIso,
    updated_at: nowIso,
    deleted_at: null,
    sync_status: 'pending',
  };
  await db.runAsync(
    `INSERT INTO inventory_items (id, product_id, location_id, quantity, unit, expiry_date, alert_days_before, unit_price, added_at, updated_at, deleted_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.product_id,
      item.location_id,
      item.quantity,
      item.unit,
      item.expiry_date,
      item.alert_days_before,
      item.unit_price,
      item.added_at,
      item.updated_at,
      null,
      'pending',
    ]
  );

  return { product, item };
}

export async function updateInventoryItemQuantity(itemId, nextQuantity) {
  const nowIso = new Date().toISOString();
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    const target = store.inventory_items.find((i) => i.id === itemId);
    if (target) {
      target.quantity = nextQuantity;
      target.updated_at = nowIso;
      target.sync_status = 'pending';
      await writeWebStore(store);
    }
    return;
  }

  const db = await getSqliteDb();
  await db.runAsync(
    `UPDATE inventory_items SET quantity = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
    [nextQuantity, nowIso, itemId]
  );
}

export async function resolveAndRemoveItem({ item, action }) {
  const nowIso = new Date().toISOString();
  const logEntry = {
    id: `log-${generateId()}`,
    product_id: item.product_id,
    action, // 'CONSUMED' | 'DISCARDED'
    quantity: Math.max(1, item.quantity || 1),
    estimated_value: Number(((item.unit_price || 0) * Math.max(1, item.quantity || 1)).toFixed(2)),
    logged_at: nowIso,
    updated_at: nowIso,
    sync_status: 'pending',
  };

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    const target = store.inventory_items.find((i) => i.id === item.id);
    if (target) {
      target.deleted_at = nowIso;
      target.updated_at = nowIso;
      target.sync_status = 'pending';
    }
    store.item_logs.push(logEntry);
    await writeWebStore(store);
    return logEntry;
  }

  const db = await getSqliteDb();
  await db.runAsync(
    `UPDATE inventory_items SET deleted_at = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
    [nowIso, nowIso, item.id]
  );
  await db.runAsync(
    `INSERT INTO item_logs (id, product_id, action, quantity, estimated_value, logged_at, updated_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      logEntry.id,
      logEntry.product_id,
      logEntry.action,
      logEntry.quantity,
      logEntry.estimated_value,
      logEntry.logged_at,
      logEntry.updated_at,
      'pending',
    ]
  );
  return logEntry;
}

export async function findProductByBarcode(barcode) {
  const clean = barcode ? String(barcode).trim() : '';
  if (!clean) return null;

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    return store.products.find((p) => p.barcode === clean && !p.deleted_at) || null;
  }

  const db = await getSqliteDb();
  return (
    (await db.getFirstAsync(
      'SELECT * FROM products WHERE barcode = ? AND deleted_at IS NULL',
      [clean]
    )) || null
  );
}

export async function updateInventoryItemAndProduct({
  itemId,
  productId,
  name,
  brand = '',
  barcode = null,
  category = '',
  image_path = null,
  location_id,
  quantity = 1,
  unit = 'pcs',
  expiry_date,
  alert_days_before = 7,
  unit_price = 0,
}) {
  const nowIso = new Date().toISOString();
  const cleanBarcode = barcode && String(barcode).trim() ? String(barcode).trim() : null;
  const cleanName = name.trim();
  const cleanBrand = brand ? brand.trim() : null;

  if (Platform.OS === 'web') {
    const store = await readWebStore();
    const prod = store.products.find((p) => p.id === productId);
    if (prod) {
      prod.name = cleanName;
      prod.brand = cleanBrand;
      prod.barcode = cleanBarcode;
      prod.category = category || prod.category;
      prod.image_path = image_path;
      prod.updated_at = nowIso;
      prod.sync_status = 'pending';
    }
    const item = store.inventory_items.find((i) => i.id === itemId);
    if (item) {
      item.location_id = location_id;
      item.quantity = Math.max(1, Number(quantity) || 1);
      item.unit = unit || 'pcs';
      item.expiry_date = expiry_date;
      item.alert_days_before = Number(alert_days_before) || 7;
      item.unit_price = Number(unit_price) || 0;
      item.updated_at = nowIso;
      item.sync_status = 'pending';
    }
    await writeWebStore(store);
    return;
  }

  const db = await getSqliteDb();
  await db.runAsync(
    `UPDATE products
     SET name = ?, brand = ?, barcode = ?, category = ?, image_path = ?, updated_at = ?, sync_status = 'pending'
     WHERE id = ?`,
    [cleanName, cleanBrand, cleanBarcode, category || null, image_path, nowIso, productId]
  );
  await db.runAsync(
    `UPDATE inventory_items
     SET location_id = ?, quantity = ?, unit = ?, expiry_date = ?, alert_days_before = ?, unit_price = ?, updated_at = ?, sync_status = 'pending'
     WHERE id = ?`,
    [
      location_id,
      Math.max(1, Number(quantity) || 1),
      unit || 'pcs',
      expiry_date,
      Number(alert_days_before) || 7,
      Number(unit_price) || 0,
      nowIso,
      itemId,
    ]
  );
}

export async function deleteInventoryItem(itemId) {
  const nowIso = new Date().toISOString();
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    const target = store.inventory_items.find((i) => i.id === itemId);
    if (target) {
      target.deleted_at = nowIso;
      target.updated_at = nowIso;
      target.sync_status = 'pending';
      await writeWebStore(store);
    }
    return;
  }

  const db = await getSqliteDb();
  await db.runAsync(
    `UPDATE inventory_items SET deleted_at = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
    [nowIso, nowIso, itemId]
  );
}

export async function clearItemLogs() {
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    store.item_logs = [];
    await writeWebStore(store);
    return;
  }

  const db = await getSqliteDb();
  await db.execAsync('DELETE FROM item_logs;');
}

export async function resetLocalDatabase() {
  if (Platform.OS === 'web') {
    const fresh = createStarterSeed();
    await writeWebStore(fresh);
    return;
  }

  const db = await getSqliteDb();
  await db.execAsync(`
    DELETE FROM item_logs;
    DELETE FROM inventory_items;
    DELETE FROM products;
    DELETE FROM storage_locations;
  `);
  await initDatabase();
}

export async function getPendingSyncBatch() {
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    return {
      storage_locations: store.storage_locations.filter((r) => r.sync_status === 'pending'),
      products: store.products.filter((r) => r.sync_status === 'pending'),
      inventory_items: store.inventory_items.filter((r) => r.sync_status === 'pending'),
      item_logs: store.item_logs.filter((r) => r.sync_status === 'pending'),
    };
  }

  const db = await getSqliteDb();
  return {
    storage_locations: await db.getAllAsync(`SELECT * FROM storage_locations WHERE sync_status = 'pending'`),
    products: await db.getAllAsync(`SELECT * FROM products WHERE sync_status = 'pending'`),
    inventory_items: await db.getAllAsync(`SELECT * FROM inventory_items WHERE sync_status = 'pending'`),
    item_logs: await db.getAllAsync(`SELECT * FROM item_logs WHERE sync_status = 'pending'`),
  };
}

export async function applyRemoteSnapshot({
  storage_locations = [],
  products = [],
  inventory_items = [],
  item_logs = [],
}) {
  if (Platform.OS === 'web') {
    const store = await readWebStore();

    const mergeTable = (localRows, remoteRows) => {
      const byId = {};
      for (const row of localRows) byId[row.id] = row;
      for (const remote of remoteRows) {
        const { workspace_id, user_id, ...clean } = remote;
        const local = byId[clean.id];
        if (
          !local ||
          !local.updated_at ||
          (clean.updated_at && clean.updated_at >= local.updated_at)
        ) {
          byId[clean.id] = { ...clean, sync_status: 'synced' };
        }
      }
      return Object.values(byId);
    };

    store.storage_locations = mergeTable(store.storage_locations, storage_locations);
    store.products = mergeTable(store.products, products);
    store.inventory_items = mergeTable(store.inventory_items, inventory_items);
    store.item_logs = mergeTable(store.item_logs, item_logs);

    await writeWebStore(store);
    return;
  }

  const db = await getSqliteDb();

  for (const r of storage_locations) {
    await db.runAsync(
      `INSERT INTO storage_locations (id, name, icon_name, image_path, sort_order, updated_at, deleted_at, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'synced')
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         icon_name = excluded.icon_name,
         image_path = excluded.image_path,
         sort_order = excluded.sort_order,
         updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at,
         sync_status = 'synced'
       WHERE excluded.updated_at >= storage_locations.updated_at`,
      [r.id, r.name, r.icon_name, r.image_path || null, r.sort_order ?? 0, r.updated_at, r.deleted_at || null]
    );
  }

  for (const r of products) {
    await db.runAsync(
      `INSERT INTO products (id, barcode, name, brand, category, image_path, default_shelf_life_days, updated_at, deleted_at, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
       ON CONFLICT(id) DO UPDATE SET
         barcode = excluded.barcode,
         name = excluded.name,
         brand = excluded.brand,
         category = excluded.category,
         image_path = excluded.image_path,
         default_shelf_life_days = excluded.default_shelf_life_days,
         updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at,
         sync_status = 'synced'
       WHERE excluded.updated_at >= products.updated_at`,
      [
        r.id,
        r.barcode || null,
        r.name,
        r.brand || null,
        r.category || null,
        r.image_path || null,
        r.default_shelf_life_days ?? null,
        r.updated_at,
        r.deleted_at || null,
      ]
    );
  }

  for (const r of inventory_items) {
    await db.runAsync(
      `INSERT INTO inventory_items (id, product_id, location_id, quantity, unit, expiry_date, alert_days_before, unit_price, added_at, updated_at, deleted_at, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
       ON CONFLICT(id) DO UPDATE SET
         product_id = excluded.product_id,
         location_id = excluded.location_id,
         quantity = excluded.quantity,
         unit = excluded.unit,
         expiry_date = excluded.expiry_date,
         alert_days_before = excluded.alert_days_before,
         unit_price = excluded.unit_price,
         updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at,
         sync_status = 'synced'
       WHERE excluded.updated_at >= inventory_items.updated_at`,
      [
        r.id,
        r.product_id,
        r.location_id,
        r.quantity ?? 1,
        r.unit || 'pcs',
        r.expiry_date,
        r.alert_days_before ?? 7,
        Number(r.unit_price) || 0,
        r.added_at || r.updated_at,
        r.updated_at,
        r.deleted_at || null,
      ]
    );
  }

  for (const r of item_logs) {
    await db.runAsync(
      `INSERT INTO item_logs (id, product_id, action, quantity, estimated_value, logged_at, updated_at, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'synced')
       ON CONFLICT(id) DO UPDATE SET
         action = excluded.action,
         quantity = excluded.quantity,
         estimated_value = excluded.estimated_value,
         logged_at = excluded.logged_at,
         updated_at = excluded.updated_at,
         sync_status = 'synced'
       WHERE excluded.updated_at >= item_logs.updated_at`,
      [
        r.id,
        r.product_id,
        r.action,
        r.quantity ?? 1,
        Number(r.estimated_value) || 0,
        r.logged_at || r.updated_at,
        r.updated_at,
      ]
    );
  }
}

export async function markAllSynced() {
  if (Platform.OS === 'web') {
    const store = await readWebStore();
    for (const table of ['storage_locations', 'products', 'inventory_items', 'item_logs']) {
      store[table].forEach((r) => {
        r.sync_status = 'synced';
      });
    }
    await writeWebStore(store);
    return;
  }

  const db = await getSqliteDb();
  await db.execAsync(`
    UPDATE storage_locations SET sync_status = 'synced' WHERE sync_status = 'pending';
    UPDATE products SET sync_status = 'synced' WHERE sync_status = 'pending';
    UPDATE inventory_items SET sync_status = 'synced' WHERE sync_status = 'pending';
    UPDATE item_logs SET sync_status = 'synced' WHERE sync_status = 'pending';
  `);
}
