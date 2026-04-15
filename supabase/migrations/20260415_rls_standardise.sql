-- ==========================================
-- MindFleet: RLS Standardisation
-- Date: 2026-04-15
-- FIX-5: Standardise all RLS policies to Pattern B (auth_utils.get_current_tenant_id())
-- Remove Pattern C (auth.jwt()) from inventory_allocations
-- Verify and re-declare missing policies for dispatch_stops and dispatch_assignments
-- ==========================================

-- 1. Fix inventory_allocations: drop Pattern C, replace with Pattern B
DROP POLICY IF EXISTS "inventory_allocations_tenant_isolation" ON public.inventory_allocations;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'inventory_allocations'
          AND policyname = 'inventory_allocations_tenant_isolation_v2'
    ) THEN
        CREATE POLICY inventory_allocations_tenant_isolation_v2
            ON public.inventory_allocations
            FOR ALL
            USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 2. Ensure dispatch_stops policies exist (re-declare safe with IF NOT EXISTS)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'dispatch_stops'
          AND policyname = 'dispatch_stops_tenant_isolation'
    ) THEN
        CREATE POLICY dispatch_stops_tenant_isolation
            ON public.dispatch_stops
            FOR ALL
            USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 3. Ensure dispatch_assignments policies exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'dispatch_assignments'
          AND policyname = 'dispatch_assignments_tenant_isolation'
    ) THEN
        CREATE POLICY dispatch_assignments_tenant_isolation
            ON public.dispatch_assignments
            FOR ALL
            USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 4. Ensure warehouses has RLS policy
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'warehouses'
          AND policyname = 'warehouses_tenant_isolation'
    ) THEN
        CREATE POLICY warehouses_tenant_isolation
            ON public.warehouses
            FOR ALL
            USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 5. Ensure ai_prompts has RLS policy
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'ai_prompts'
          AND policyname = 'ai_prompts_tenant_isolation'
    ) THEN
        CREATE POLICY ai_prompts_tenant_isolation
            ON public.ai_prompts
            FOR ALL
            USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 6. Verify all targeted tables have RLS enabled
ALTER TABLE IF EXISTS public.inventory_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.dispatch_stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.dispatch_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_prompts ENABLE ROW LEVEL SECURITY;

-- 7. Confirm policies via audit query (for manual verification after applying)
-- Run this in Supabase SQL editor to verify:
-- SELECT tablename, policyname, cmd, qual
-- FROM pg_policies
-- WHERE tablename IN ('inventory_allocations','dispatch_stops','dispatch_assignments','warehouses','ai_prompts')
-- ORDER BY tablename;

NOTIFY pgrst, 'reload schema';
