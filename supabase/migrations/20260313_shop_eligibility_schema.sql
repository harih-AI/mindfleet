-- ==========================================
-- MindFleet Core: Shop Eligibility Schema
-- ==========================================

-- 1. Ensure shops has status column
ALTER TABLE public.shops ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- 2. Create shop_cadence table
CREATE TABLE IF NOT EXISTS public.shop_cadence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    cadence_type TEXT NOT NULL, -- daily, alternate_day, weekly, custom
    day_of_week INTEGER,      -- 0-6 (Sun-Sat) for weekly
    custom_config JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tenant_id, shop_id)
);

-- 3. Create credit_limits table
CREATE TABLE IF NOT EXISTS public.credit_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    credit_hold BOOLEAN NOT NULL DEFAULT false,
    credit_limit NUMERIC DEFAULT 0,
    current_balance NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tenant_id, shop_id)
);

-- 4. Enable RLS
ALTER TABLE public.shop_cadence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_limits ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'shop_cadence_isolation') THEN
        CREATE POLICY shop_cadence_isolation ON public.shop_cadence
            FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'credit_limits_isolation') THEN
        CREATE POLICY credit_limits_isolation ON public.credit_limits
            FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;

-- 6. Reload cache
NOTIFY pgrst, 'reload schema';
