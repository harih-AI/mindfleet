-- ==========================================
-- MindFleet Core: Master Schema Consolidation
-- ==========================================

-- 1. Fix tenant_memberships role constraint
ALTER TABLE public.tenant_memberships 
DROP CONSTRAINT IF EXISTS tenant_memberships_role_check;

ALTER TABLE public.tenant_memberships 
ADD CONSTRAINT tenant_memberships_role_check 
CHECK (role IN ('OWNER', 'ADMIN', 'MANAGER', 'STAFF'));

-- 2. Fix tenant_settings columns
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenant_settings' AND column_name='settings') THEN
        ALTER TABLE public.tenant_settings ADD COLUMN settings JSONB DEFAULT '{}'::JSONB;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenant_settings' AND column_name='dispatch_policy') THEN
        ALTER TABLE public.tenant_settings ADD COLUMN dispatch_policy JSONB DEFAULT '{}'::JSONB;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenant_settings' AND column_name='feature_flags') THEN
        ALTER TABLE public.tenant_settings ADD COLUMN feature_flags JSONB DEFAULT '{}'::JSONB;
    END IF;
END $$;

-- 3. Fix shops table columns (Lat/Lng/Address/Registry)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shops' AND column_name='registry_initialized') THEN
        ALTER TABLE public.shops ADD COLUMN registry_initialized BOOLEAN DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shops' AND column_name='geo_lat') THEN
        ALTER TABLE public.shops ADD COLUMN geo_lat NUMERIC NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shops' AND column_name='geo_lng') THEN
        ALTER TABLE public.shops ADD COLUMN geo_lng NUMERIC NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='shops' AND column_name='address') THEN
        ALTER TABLE public.shops ADD COLUMN address TEXT;
    END IF;
END $$;

-- 4. Create sku_catalog table
CREATE TABLE IF NOT EXISTS public.sku_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    catalog_initialized BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Create usage_counters (Safety check)
CREATE TABLE IF NOT EXISTS public.usage_counters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    shops_count INTEGER DEFAULT 0,
    vehicles_count INTEGER DEFAULT 0,
    dispatch_runs INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Enable RLS and Add Policies for new tables
ALTER TABLE public.sku_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    -- Policy for sku_catalog
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sku_catalog_isolation') THEN
        CREATE POLICY sku_catalog_isolation ON public.sku_catalog FOR ALL TO authenticated USING (auth_utils.get_current_role() = 'platform_admin' OR tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    -- Policy for usage_counters
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'usage_counters_isolation') THEN
        CREATE POLICY usage_counters_isolation ON public.usage_counters FOR ALL TO authenticated USING (auth_utils.get_current_role() = 'platform_admin' OR tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    -- Policy for tenant_settings
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_settings_isolation') THEN
        CREATE POLICY tenant_settings_isolation ON public.tenant_settings FOR ALL TO authenticated USING (auth_utils.get_current_role() = 'platform_admin' OR tenant_id = auth_utils.get_current_tenant_id());
    END IF;
END $$;
