-- 20260314_tenant_plan_schema.sql

CREATE TABLE IF NOT EXISTS public.tenant_plan_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    monthly_token_limit INTEGER NOT NULL DEFAULT 100000,
    daily_token_limit INTEGER NOT NULL DEFAULT 10000,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id)
);

-- Index for plan lookup
CREATE INDEX IF NOT EXISTS idx_tenant_plan_tenant_id ON public.tenant_plan_state(tenant_id);

-- RLS
ALTER TABLE public.tenant_plan_state ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'tenant_plan_state' AND policyname = 'Users can view their tenant plan'
    ) THEN
        CREATE POLICY "Users can view their tenant plan"
            ON public.tenant_plan_state FOR SELECT
            USING (tenant_id = (current_setting('app.current_tenant_id', true))::uuid);
    END IF;
END $$;

-- Seed some default plans for existing tenants
INSERT INTO public.tenant_plan_state (tenant_id, plan_name, monthly_token_limit, daily_token_limit)
SELECT id, 'Starter', 100000, 10000 FROM public.tenants
ON CONFLICT (tenant_id) DO NOTHING;
