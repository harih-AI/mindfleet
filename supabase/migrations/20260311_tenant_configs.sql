-- ==========================================
-- MindFleet Core: Tenant Configuration Store
-- ==========================================

CREATE TABLE IF NOT EXISTS public.tenant_configs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    config_key  TEXT NOT NULL,
    config_value JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT tenant_configs_unique UNIQUE (tenant_id, config_key)
);

-- Index for fast per-tenant lookups
CREATE INDEX IF NOT EXISTS idx_tenant_configs_tenant_id ON public.tenant_configs(tenant_id);

-- Row Level Security
ALTER TABLE public.tenant_configs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_configs_isolation') THEN
        CREATE POLICY tenant_configs_isolation
        ON public.tenant_configs
        FOR ALL
        TO authenticated
        USING (
            auth_utils.get_current_role() = 'platform_admin'
            OR tenant_id = auth_utils.get_current_tenant_id()
        );
    END IF;
END $$;
