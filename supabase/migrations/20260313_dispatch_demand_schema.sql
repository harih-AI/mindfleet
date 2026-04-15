-- ==========================================
-- MindFleet Core: Dispatch Demand Schema
-- ==========================================

-- 1. Patch sku_catalog for demand logic
ALTER TABLE public.sku_catalog ADD COLUMN IF NOT EXISTS sku_code TEXT;
ALTER TABLE public.sku_catalog ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.sku_catalog ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'; -- active, inactive, discontinued, out_of_supply
ALTER TABLE public.sku_catalog ADD COLUMN IF NOT EXISTS default_dispatch_qty INTEGER NOT NULL DEFAULT 1;

-- 2. Create dispatch_line_items table
CREATE TABLE IF NOT EXISTS public.dispatch_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    sku_id UUID NOT NULL REFERENCES public.sku_catalog(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.dispatch_line_items ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
CREATE POLICY "Tenant isolation for dispatch_line_items" ON public.dispatch_line_items
    FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_dispatch_line_items_run ON public.dispatch_line_items(tenant_id, dispatch_run_id);
CREATE INDEX IF NOT EXISTS idx_dispatch_line_items_shop ON public.dispatch_line_items(tenant_id, shop_id);

-- 6. Reload cache
NOTIFY pgrst, 'reload schema';
