-- ==========================================
-- MindFleet Core: Dispatch Confidence Schema
-- ==========================================

-- 1. Add confidence_score to dispatch_runs
ALTER TABLE public.dispatch_runs
ADD COLUMN IF NOT EXISTS confidence_score INTEGER,
ADD COLUMN IF NOT EXISTS confidence_components JSONB;

-- 2. Reload schema cache
NOTIFY pgrst, 'reload schema';
