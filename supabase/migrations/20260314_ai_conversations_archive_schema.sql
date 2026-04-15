-- 20260314_ai_conversations_archive_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_conversations_archive (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    conversation_id TEXT NOT NULL,
    user_id UUID NOT NULL,
    message_role TEXT NOT NULL,
    message_content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL,
    archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for archival lookup
CREATE INDEX IF NOT EXISTS idx_ai_conversations_archive_tenant ON public.ai_conversations_archive(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_archive_created ON public.ai_conversations_archive(created_at);

-- RLS
ALTER TABLE public.ai_conversations_archive ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_conversations_archive' AND policyname = 'Users can view their tenant archived conversations'
    ) THEN
        CREATE POLICY "Users can view their tenant archived conversations"
            ON public.ai_conversations_archive FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;
