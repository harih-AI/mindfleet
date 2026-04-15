-- 20260314_ai_usage_monthly_summary_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_usage_monthly_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    usage_month DATE NOT NULL,
    total_requests INTEGER NOT NULL DEFAULT 0,
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id, usage_month)
);

-- Index for tenant level aggregations
CREATE INDEX IF NOT EXISTS idx_ai_usage_monthly_summary_tenant_id ON public.ai_usage_monthly_summary(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_monthly_summary_usage_month ON public.ai_usage_monthly_summary(usage_month);

-- RLS
ALTER TABLE public.ai_usage_monthly_summary ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_usage_monthly_summary' AND policyname = 'Users can view their tenant ai usage monthly summary'
    ) THEN
        CREATE POLICY "Users can view their tenant ai usage monthly summary"
            ON public.ai_usage_monthly_summary FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;

-- 2. Aggregation RPC
CREATE OR REPLACE FUNCTION public.aggregate_ai_usage_monthly()
RETURNS TABLE (
    tenant_id UUID,
    usage_month DATE,
    total_requests BIGINT,
    prompt_tokens BIGINT,
    completion_tokens BIGINT,
    total_tokens BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        a.tenant_id,
        DATE_TRUNC('month', a.created_at)::DATE AS usage_month,
        COUNT(*)::BIGINT AS total_requests,
        SUM(a.prompt_tokens)::BIGINT AS prompt_tokens,
        SUM(a.completion_tokens)::BIGINT AS completion_tokens,
        SUM(a.total_tokens)::BIGINT AS total_tokens
    FROM public.ai_usage a
    GROUP BY a.tenant_id, usage_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
