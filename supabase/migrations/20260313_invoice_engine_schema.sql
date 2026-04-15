-- ==========================================
-- MindFleet Core: Invoice Engine Schema
-- ==========================================

DO $$ 
BEGIN
    -- 1. Patch sku_catalog with unit_price
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sku_catalog' AND column_name='unit_price') THEN
        ALTER TABLE public.sku_catalog ADD COLUMN unit_price NUMERIC NOT NULL DEFAULT 0;
    END IF;

    -- 2. Create invoices table
    CREATE TABLE IF NOT EXISTS public.invoices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
        shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
        dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
        invoice_number TEXT NOT NULL,
        total_amount NUMERIC NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'generated', -- generated, paid, cancelled
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE(tenant_id, invoice_number)
    );

    -- 3. Create invoice_line_items table
    CREATE TABLE IF NOT EXISTS public.invoice_line_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
        invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
        sku_id UUID NOT NULL REFERENCES public.sku_catalog(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL DEFAULT 0,
        unit_price NUMERIC NOT NULL DEFAULT 0,
        line_total NUMERIC NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- 4. Enable RLS
    ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;

    -- 5. RLS Policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'invoices_isolation') THEN
        CREATE POLICY invoices_isolation ON public.invoices 
        FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'invoice_line_items_isolation') THEN
        CREATE POLICY invoice_line_items_isolation ON public.invoice_line_items 
        FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    -- 6. Indexes
    CREATE INDEX IF NOT EXISTS idx_invoices_run ON public.invoices(tenant_id, dispatch_run_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_shop ON public.invoices(tenant_id, shop_id);
    CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice ON public.invoice_line_items(invoice_id);

END $$;
