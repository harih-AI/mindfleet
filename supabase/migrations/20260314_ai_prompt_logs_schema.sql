-- 20260314_ai_prompt_logs_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_prompt_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    request_id TEXT NOT NULL,
    model TEXT NOT NULL,
    provider TEXT NOT NULL,
    prompt_text TEXT NOT NULL,
    response_text TEXT NOT NULL,
    request_metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for traceability
CREATE INDEX IF NOT EXISTS idx_ai_prompt_logs_tenant_id ON public.ai_prompt_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_prompt_logs_request_id ON public.ai_prompt_logs(request_id);
CREATE INDEX IF NOT EXISTS idx_ai_prompt_logs_created_at ON public.ai_prompt_logs(created_at);

-- RLS
ALTER TABLE public.ai_prompt_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_prompt_logs' AND policyname = 'Users can view their tenant ai prompt logs'
    ) THEN
        CREATE POLICY "Users can view their tenant ai prompt logs"
            ON public.ai_prompt_logs FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;
