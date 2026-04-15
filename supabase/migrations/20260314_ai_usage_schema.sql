-- 20260314_ai_usage_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    request_id TEXT NOT NULL,
    model TEXT NOT NULL,
    provider TEXT NOT NULL,
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for tenant level aggregations
CREATE INDEX IF NOT EXISTS idx_ai_usage_tenant_id ON public.ai_usage(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_request_id ON public.ai_usage(request_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_created_at ON public.ai_usage(created_at);

-- RLS
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_usage' AND policyname = 'Users can view their tenant ai usage'
    ) THEN
        CREATE POLICY "Users can view their tenant ai usage"
            ON public.ai_usage FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;
