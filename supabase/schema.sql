-- ============================================================================
-- Expira — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Paste this entire file into your Supabase project's SQL Editor and click Run.
-- ============================================================================

-- 1. Workspaces (1 personal workspace per user by default; future-proof for shared pantries)
CREATE TABLE IF NOT EXISTS public.workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL DEFAULT 'My Pantry',
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Storage Locations (Pantry, Fridge, Freezer, Cellar, Other + Custom)
CREATE TABLE IF NOT EXISTS public.storage_locations (
    id TEXT PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'cube-outline',
    image_path TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

-- 3. Master Product Catalog (Reusable across batches & offline barcode cache)
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    barcode TEXT,
    name TEXT NOT NULL,
    brand TEXT,
    category TEXT,
    image_path TEXT,
    default_shelf_life_days INTEGER,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(workspace_id, barcode)
);

-- 4. Active Inventory Batches (Tracks specific expiry dates per batch)
CREATE TABLE IF NOT EXISTS public.inventory_items (
    id TEXT PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    location_id TEXT NOT NULL REFERENCES public.storage_locations(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'pcs',
    expiry_date DATE NOT NULL,
    alert_days_before INTEGER NOT NULL DEFAULT 7,
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

-- 5. Consumption & Waste Audit Log (Powers Reports & Financial Impact)
CREATE TABLE IF NOT EXISTS public.item_logs (
    id TEXT PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('CONSUMED', 'DISCARDED')),
    quantity INTEGER NOT NULL,
    estimated_value NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast sync & expiry queries
CREATE INDEX IF NOT EXISTS idx_locations_user ON public.storage_locations(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_products_user_barcode ON public.products(user_id, barcode);
CREATE INDEX IF NOT EXISTS idx_inventory_user_expiry ON public.inventory_items(user_id, expiry_date);
CREATE INDEX IF NOT EXISTS idx_logs_user_date ON public.item_logs(user_id, logged_at);

-- Enable Row Level Security (RLS)
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_logs ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only read/write their own rows
CREATE POLICY "Users manage own workspaces" ON public.workspaces
    FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users manage own storage_locations" ON public.storage_locations
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own products" ON public.products
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own inventory_items" ON public.inventory_items
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own item_logs" ON public.item_logs
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
