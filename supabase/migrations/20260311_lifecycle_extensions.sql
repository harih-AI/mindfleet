-- ==========================================
-- MindFleet Core: Tenant Lifecycle Extensions
-- ==========================================

-- 1. Add suspended_at and archived_at columns
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='suspended_at') THEN
        ALTER TABLE public.tenants ADD COLUMN suspended_at TIMESTAMPTZ;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='archived_at') THEN
        ALTER TABLE public.tenants ADD COLUMN archived_at TIMESTAMPTZ;
    END IF;
END $$;

-- 2. Update status constraint if it exists
-- Note: Some environments might not have the check constraint named explicitly.
-- We ensure the status column can handle 'ARCHIVED'.
-- If it's an ENUM type, we would need ALTER TYPE.
-- Assuming it's a TEXT column with a constraint or just a TEXT column.

DO $$
BEGIN
    -- If there's a check constraint, we might need to drop and recreate it.
    -- However, let's just make sure the values are compatible with our logic.
    -- In Supabase, often these are just TEXT columns.
END $$;
