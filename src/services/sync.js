import { isSupabaseConfigured, supabase } from './supabase';
import { getPendingSyncBatch, markAllSynced } from './database';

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
 * Pushes local pending changes up to Supabase.
 * Safe no-op when running in local-only offline mode.
 */
export async function syncWithCloud(user) {
  if (!isSupabaseConfigured || !supabase || !user?.id || user.isGuest) {
    return { status: 'local_only', pushed: 0 };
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

  return { status: 'synced', pushed, syncedAt: new Date().toISOString() };
}
