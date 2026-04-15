-- 20260314_ai_request_logs_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_request_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    request_id TEXT NOT NULL,
    prompt TEXT NOT NULL,
    response TEXT,
    model TEXT NOT NULL,
    provider TEXT NOT NULL,
    prompt_tokens INTEGER DEFAULT 0,
    completion_tokens INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    latency_ms INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'success',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for traceability
CREATE INDEX IF NOT EXISTS idx_ai_request_logs_tenant_id ON public.ai_request_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_request_logs_request_id ON public.ai_request_logs(request_id);
CREATE INDEX IF NOT EXISTS idx_ai_request_logs_created_at ON public.ai_request_logs(created_at);

-- RLS
ALTER TABLE public.ai_request_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_request_logs' AND policyname = 'Users can view their tenant ai request logs'
    ) THEN
        CREATE POLICY "Users can view their tenant ai request logs"
            ON public.ai_request_logs FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;
