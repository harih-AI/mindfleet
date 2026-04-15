-- ==========================================
-- MindFleet Core: Feature Flag System
-- ==========================================

CREATE TABLE IF NOT EXISTS public.feature_flags (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    flag_key    TEXT NOT NULL,
    flag_value  BOOLEAN DEFAULT false,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT feature_flags_unique UNIQUE (tenant_id, flag_key)
);

-- Index for fast per-tenant flag lookups
CREATE INDEX IF NOT EXISTS idx_feature_flags_tenant_id ON public.feature_flags(tenant_id);

-- Row Level Security
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'feature_flags_isolation') THEN
        CREATE POLICY feature_flags_isolation
        ON public.feature_flags
        FOR ALL
        TO authenticated
        USING (
            auth_utils.get_current_role() = 'platform_admin'
            OR tenant_id = auth_utils.get_current_tenant_id()
        );
    END IF;
END $$;
