-- ==========================================
-- MindFleet Core: Dispatch Persistence Tables
-- ==========================================

-- 1. Ensure dispatch_runs has consistent columns (aligning with previous fixes)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dispatch_runs' AND column_name = 'created_by_user_id') THEN
        ALTER TABLE dispatch_runs RENAME COLUMN created_by TO created_by_user_id;
    END IF;
END $$;

-- 2. Create dispatch_assignments table
CREATE TABLE IF NOT EXISTS public.dispatch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL, -- References shops(id) if exists, else generic uuid
    vehicle_id UUID,        -- References vehicles(id) if exists
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create dispatch_stops table
CREATE TABLE IF NOT EXISTS public.dispatch_stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    vehicle_id UUID,
    shop_id UUID NOT NULL,
    stop_order INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Enable RLS
ALTER TABLE public.dispatch_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_stops ENABLE ROW LEVEL SECURITY;

-- 5. Add RLS Policies (using helpers if available)
CREATE POLICY "Tenant isolation for dispatch_assignments" ON public.dispatch_assignments
    FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());

CREATE POLICY "Tenant isolation for dispatch_stops" ON public.dispatch_stops
    FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());

-- 6. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dispatch_assignments_run ON public.dispatch_assignments(tenant_id, dispatch_run_id);
CREATE INDEX IF NOT EXISTS idx_dispatch_stops_run ON public.dispatch_stops(tenant_id, dispatch_run_id);

-- 7. Reload Schema Cache
NOTIFY pgrst, 'reload schema';
