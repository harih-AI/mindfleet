-- 20260314_ai_request_log_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_request_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    idempotency_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    response_payload JSONB,
    status TEXT NOT NULL DEFAULT 'processing',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Ensure key is unique within a tenant
    UNIQUE(tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_ai_request_log_tenant_key ON public.ai_request_log(tenant_id, idempotency_key);

-- RLS
ALTER TABLE public.ai_request_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_request_log' AND policyname = 'Users can view their tenant ai request logs'
    ) THEN
        CREATE POLICY "Users can view their tenant ai request logs"
            ON public.ai_request_log FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;
