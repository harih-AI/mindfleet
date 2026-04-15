-- ==========================================
-- MindFleet Core: Event Journal Audit Schema
-- ==========================================

DO $$ 
BEGIN
    -- 1. Ensure event_journal table exists
    CREATE TABLE IF NOT EXISTS public.event_journal (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
        user_id UUID,
        event_type TEXT NOT NULL,
        event_category TEXT NOT NULL CHECK (event_category IN ('LIFECYCLE', 'ACCESS', 'CONFIG', 'SYSTEM')),
        metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
        created_at TIMESTAMPTZ DEFAULT now()
    );

    -- 2. Handle legacy columns if they exist (Migration from actor_user_id/payload)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='event_journal' AND column_name='actor_user_id') THEN
        ALTER TABLE public.event_journal RENAME COLUMN actor_user_id TO user_id;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='event_journal' AND column_name='payload') THEN
        ALTER TABLE public.event_journal RENAME COLUMN payload TO metadata;
    END IF;

    -- 3. Ensure index for fast audit lookups
    CREATE INDEX IF NOT EXISTS idx_event_journal_tenant_id ON public.event_journal(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_event_journal_created_at ON public.event_journal(created_at DESC);

    -- 4. Enable RLS
    ALTER TABLE public.event_journal ENABLE ROW LEVEL SECURITY;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'event_journal_isolation') THEN
        CREATE POLICY event_journal_isolation ON public.event_journal 
        FOR SELECT TO authenticated 
        USING (auth_utils.get_current_role() = 'platform_admin' OR tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;
