-- ==========================================
-- MindFleet Core: Dispatch Execution Schema Patch
-- ==========================================

-- 1. Patch dispatch_runs for execution tracking
ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS execution_started_at TIMESTAMPTZ;

-- 2. Patch dispatch_assignments for status tracking
ALTER TABLE public.dispatch_assignments ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';

-- 3. Patch dispatch_stops for execution state tracking
ALTER TABLE public.dispatch_stops ADD COLUMN IF NOT EXISTS execution_state TEXT NOT NULL DEFAULT 'pending';

-- 4. Reload Schema Cache
NOTIFY pgrst, 'reload schema';
