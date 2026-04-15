-- ==========================================
-- MindFleet Core: Extend Event Category for Inventory
-- ==========================================

DO $$ 
BEGIN
    -- Update the check constraint to include INVENTORY
    ALTER TABLE public.event_journal 
    DROP CONSTRAINT IF EXISTS event_journal_event_category_check;

    ALTER TABLE public.event_journal 
    ADD CONSTRAINT event_journal_event_category_check 
    CHECK (event_category IN ('LIFECYCLE', 'ACCESS', 'CONFIG', 'SYSTEM', 'INVENTORY'));
END $$;
