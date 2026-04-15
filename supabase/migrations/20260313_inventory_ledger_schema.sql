-- ==========================================
-- MindFleet Core: Inventory & FIFO Ledger
-- ==========================================

CREATE TABLE IF NOT EXISTS public.inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    warehouse_id UUID NOT NULL,
    sku_id UUID NOT NULL,
    batch_number TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
    expiry_date DATE NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'depleted')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for FIFO retrieval
CREATE INDEX IF NOT EXISTS idx_inventory_batches_fifo 
ON public.inventory_batches (tenant_id, sku_id, expiry_date, created_at)
WHERE remaining_quantity > 0 AND status = 'active';

-- Enable RLS
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation Policy
CREATE POLICY "tenant_isolation_policy" ON public.inventory_batches
FOR ALL USING (tenant_id = auth.uid()); -- Simplified for now, or based on JWT tenant_id
