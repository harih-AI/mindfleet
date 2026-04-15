-- ==========================================
-- MindFleet Core: Event Schema Enhancement
-- ==========================================

DO $$ 
BEGIN
    -- 1. Add entity tracking columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='event_journal' AND column_name='entity_type') THEN
        ALTER TABLE public.event_journal ADD COLUMN entity_type TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='event_journal' AND column_name='entity_id') THEN
        ALTER TABLE public.event_journal ADD COLUMN entity_id UUID;
    END IF;

    -- 2. Ensure event_category exists (Defensive fix)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='event_journal' AND column_name='event_category') THEN
        ALTER TABLE public.event_journal ADD COLUMN event_category TEXT NOT NULL DEFAULT 'system';
    END IF;

    -- 3. Update event_category check constraint
    ALTER TABLE public.event_journal 
    DROP CONSTRAINT IF EXISTS event_journal_event_category_check;

    ALTER TABLE public.event_journal 
    ADD CONSTRAINT event_journal_event_category_check 
    CHECK (event_category IN ('tenant', 'dispatch', 'inventory', 'billing', 'system', 'LIFECYCLE', 'ACCESS', 'CONFIG'));

    -- 4. Add indexes for entity lookup
    CREATE INDEX IF NOT EXISTS idx_event_journal_entity ON public.event_journal(entity_type, entity_id);

END $$;
