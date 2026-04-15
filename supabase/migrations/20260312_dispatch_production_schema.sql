-- ==========================================
-- MindFleet Core: Production Dispatch Schema
-- ==========================================

-- 1. Patch dispatch_runs for consistency
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS dispatch_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS inputs_hash TEXT NOT NULL DEFAULT 'initial_draft';
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS objective_config JSONB;
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ;
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 2. Re-create dispatch_assignments with Production Spec
DROP TABLE IF EXISTS public.dispatch_assignments CASCADE;
CREATE TABLE public.dispatch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    dispatch_version INTEGER NOT NULL DEFAULT 1,
    staff_id UUID NOT NULL REFERENCES public.staff_profiles(id),
    stops_count INTEGER NOT NULL DEFAULT 0,
    distance_est_km NUMERIC,
    sla_risk_score NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Re-create dispatch_stops with Production Spec
DROP TABLE IF EXISTS public.dispatch_stops CASCADE;
CREATE TABLE public.dispatch_stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    assignment_id UUID NOT NULL REFERENCES public.dispatch_assignments(id) ON DELETE CASCADE,
    dispatch_version INTEGER NOT NULL DEFAULT 1,
    shop_id UUID NOT NULL,
    stop_order INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Enable RLS
ALTER TABLE public.dispatch_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_stops ENABLE ROW LEVEL SECURITY;

-- 5. Production RLS Policies
-- Assignments
CREATE POLICY "Admin/Manager access assignments" ON public.dispatch_assignments
    FOR ALL USING (auth_utils.get_current_role() IN ('OWNER', 'ADMIN', 'MANAGER'));

CREATE POLICY "Staff SELECT own assignments" ON public.dispatch_assignments
    FOR SELECT USING (
        staff_id IN (
            SELECT id FROM public.staff_profiles 
            WHERE user_id = auth_utils.get_current_user_id() 
            AND tenant_id = dispatch_assignments.tenant_id
        )
    );

-- Stops
CREATE POLICY "Admin/Manager access stops" ON public.dispatch_stops
    FOR ALL USING (auth_utils.get_current_role() IN ('OWNER', 'ADMIN', 'MANAGER'));

CREATE POLICY "Staff SELECT own stops" ON public.dispatch_stops
    FOR SELECT USING (
        assignment_id IN (
            SELECT id FROM public.dispatch_assignments 
            WHERE staff_id IN (
                SELECT id FROM public.staff_profiles 
                WHERE user_id = auth_utils.get_current_user_id() 
                AND tenant_id = dispatch_stops.tenant_id
            )
        )
    );

-- 6. Production Indexing Strategy
-- Run Unique check
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_dispatch_runs_date ON public.dispatch_runs(tenant_id, dispatch_date);

-- Assignment Unique check
CREATE UNIQUE INDEX IF NOT EXISTS idx_dispatch_assignments_unique 
ON public.dispatch_assignments(tenant_id, dispatch_run_id, dispatch_version, staff_id);

-- Stop Unique check
CREATE UNIQUE INDEX IF NOT EXISTS idx_dispatch_stops_unique 
ON public.dispatch_stops(tenant_id, assignment_id, dispatch_version, stop_order);

-- 7. Reload Cache
NOTIFY pgrst, 'reload schema';
