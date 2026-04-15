-- ==========================================
-- MindFleet Core: Dispatch Approval Patch
-- ==========================================

ALTER TABLE public.dispatch_runs ADD COLUMN IF NOT EXISTS approved_by_user_id UUID REFERENCES public.users(id);

-- Ensure status check includes 'approved' if it doesn't already
-- (Note: In Supabase/Postgres, modifying a check constraint requires dropping and re-creating it)
DO $$ 
BEGIN
    ALTER TABLE public.dispatch_runs DROP CONSTRAINT IF EXISTS dispatch_runs_status_check;
    ALTER TABLE public.dispatch_runs ADD CONSTRAINT dispatch_runs_status_check 
        CHECK (status IN ('PLANNED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'draft', 'planning', 'finalized', 'approved', 'executing'));
END $$;

NOTIFY pgrst, 'reload schema';
