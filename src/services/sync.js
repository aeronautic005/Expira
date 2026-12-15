import { isSupabaseConfigured, supabase } from './supabase';
import {
  applyRemoteSnapshot,
  getPendingSyncBatch,
  markAllSynced,
} from './database';

/**
 * Ensures the signed-in user has a default personal workspace in Supabase.
 */
async function ensureWorkspace(userId) {
  const { data: existing, error: selectErr } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', userId)
    .limit(1)
    .maybeSingle();

  if (selectErr) throw selectErr;
  if (existing?.id) return existing.id;

  const { data: created, error: insertErr } = await supabase
    .from('workspaces')
    .insert({ name: 'My Pantry', owner_id: userId })
    .select('id')
    .single();

  if (insertErr) throw insertErr;
  return created.id;
}

/**
 * Two-Way Cloud Sync with Supabase:
 * 1. Pushes any local pending edits up to Supabase.
 * 2. Pulls all cloud records for this user down and merges them into local storage
 *    (so reinstalling the app or logging in on a new phone restores everything!).
 */
export async function syncWithCloud(user) {
  if (!isSupabaseConfigured || !supabase || !user?.id || user.isGuest) {
    return { status: 'local_only', pushed: 0, pulled: 0 };
  }

  const workspaceId = await ensureWorkspace(user.id);
  const pending = await getPendingSyncBatch();
  let pushed = 0;

  const attachMeta = (rows) =>
    rows.map(({ sync_status, ...rest }) => ({
      ...rest,
      workspace_id: workspaceId,
      user_id: user.id,
    }));

  // --- 1. PUSH LOCAL PENDING CHANGES ---
  if (pending.storage_locations.length > 0) {
    const { error } = await supabase
      .from('storage_locations')
      .upsert(attachMeta(pending.storage_locations));
    if (error) throw error;
    pushed += pending.storage_locations.length;
  }

  if (pending.products.length > 0) {
    const { error } = await supabase
      .from('products')
      .upsert(attachMeta(pending.products));
    if (error) throw error;
    pushed += pending.products.length;
  }

  if (pending.inventory_items.length > 0) {
    const { error } = await supabase
      .from('inventory_items')
      .upsert(attachMeta(pending.inventory_items));
    if (error) throw error;
    pushed += pending.inventory_items.length;
  }

  if (pending.item_logs.length > 0) {
    const { error } = await supabase
      .from('item_logs')
      .upsert(attachMeta(pending.item_logs));
    if (error) throw error;
    pushed += pending.item_logs.length;
  }

  if (pushed > 0) {
    await markAllSynced();
  }

  // --- 2. PULL CLOUD SNAPSHOT FOR THIS USER ---
  const [locRes, prodRes, itemRes, logRes] = await Promise.all([
    supabase.from('storage_locations').select('*').eq('user_id', user.id),
    supabase.from('products').select('*').eq('user_id', user.id),
    supabase.from('inventory_items').select('*').eq('user_id', user.id),
    supabase.from('item_logs').select('*').eq('user_id', user.id),
  ]);

  if (locRes.error) throw locRes.error;
  if (prodRes.error) throw prodRes.error;
  if (itemRes.error) throw itemRes.error;
  if (logRes.error) throw logRes.error;

  const snapshot = {
    storage_locations: locRes.data || [],
    products: prodRes.data || [],
    inventory_items: itemRes.data || [],
    item_logs: logRes.data || [],
  };

  const pulled =
    snapshot.storage_locations.length +
    snapshot.products.length +
    snapshot.inventory_items.length +
    snapshot.item_logs.length;

  if (pulled > 0) {
    await applyRemoteSnapshot(snapshot);
  }

  return {
    status: 'synced',
    pushed,
    pulled,
    syncedAt: new Date().toISOString(),
  };
}
