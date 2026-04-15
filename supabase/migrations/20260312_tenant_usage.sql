-- ==========================================
-- MindFleet Core: Tenant Usage Telemetry
-- ==========================================

CREATE TABLE IF NOT EXISTS public.tenant_usage_counters (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    metric_key  TEXT NOT NULL,
    metric_value BIGINT DEFAULT 0,
    updated_at  TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT tenant_usage_unique UNIQUE (tenant_id, metric_key)
);

-- Enable RLS
ALTER TABLE public.tenant_usage_counters ENABLE ROW LEVEL SECURITY;

-- Isolation Policy: Tenants can only see their own telemetry
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_usage_isolation') THEN
        CREATE POLICY tenant_usage_isolation ON public.tenant_usage_counters
        FOR ALL TO authenticated
        USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_tenant_usage_key ON public.tenant_usage_counters(tenant_id, metric_key);

-- Atomic increment function
CREATE OR REPLACE FUNCTION public.increment_tenant_usage(t_id UUID, m_key TEXT, inc_val BIGINT)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.tenant_usage_counters (tenant_id, metric_key, metric_value)
    VALUES (t_id, m_key, inc_val)
    ON CONFLICT (tenant_id, metric_key)
    DO UPDATE SET 
        metric_value = public.tenant_usage_counters.metric_value + inc_val,
        updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
