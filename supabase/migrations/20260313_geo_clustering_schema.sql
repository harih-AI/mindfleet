-- ==========================================
-- MindFleet Core: Geo Clustering Schema
-- ==========================================

-- 1. Create dispatch_clusters table
CREATE TABLE IF NOT EXISTS public.dispatch_clusters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    cluster_id TEXT NOT NULL,
    shop_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Create cluster_shops mapping table for easier querying
CREATE TABLE IF NOT EXISTS public.cluster_shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    cluster_uuid UUID NOT NULL REFERENCES public.dispatch_clusters(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.dispatch_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cluster_shops ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
CREATE POLICY "Tenant isolation for dispatch_clusters" ON public.dispatch_clusters
    FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());

CREATE POLICY "Tenant isolation for cluster_shops" ON public.cluster_shops
    FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_dispatch_clusters_run ON public.dispatch_clusters(tenant_id, dispatch_run_id);
CREATE INDEX IF NOT EXISTS idx_cluster_shops_cluster ON public.cluster_shops(tenant_id, cluster_uuid);

-- 6. Reload cache
NOTIFY pgrst, 'reload schema';
