-- ==========================================
-- MindFleet Core: FIFO Inventory Allocations
-- ==========================================

-- Table to store the mapping between a dispatch run demand and specific inventory batches
CREATE TABLE IF NOT EXISTS public.inventory_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    dispatch_run_id UUID NOT NULL REFERENCES public.dispatch_runs(id) ON DELETE CASCADE,
    sku_id UUID NOT NULL,
    batch_id UUID NOT NULL REFERENCES public.inventory_batches(id),
    allocated_quantity INTEGER NOT NULL CHECK (allocated_quantity > 0),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for quick lookup of allocations per run
CREATE INDEX IF NOT EXISTS idx_inventory_allocations_run 
ON public.inventory_allocations (tenant_id, dispatch_run_id);

-- Enable RLS
ALTER TABLE public.inventory_allocations ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation Policy
CREATE POLICY "inventory_allocations_tenant_isolation" ON public.inventory_allocations
FOR ALL USING (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid);

-- ==========================================
-- Transactional FIFO Allocation RPC
-- ==========================================
-- This function processes multiple line items and performs FIFO allocation atomically.
-- It returns the created allocation records.

CREATE OR REPLACE FUNCTION public.allocate_inventory_fifo(
    p_tenant_id UUID,
    p_dispatch_run_id UUID,
    p_line_items JSONB -- Array of {sku_id: string, quantity: number}
)
RETURNS SETOF public.inventory_allocations
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item JSONB;
    v_sku_id UUID;
    v_needed_qty INTEGER;
    v_batch RECORD;
    v_allocated_qty INTEGER;
    v_remaining_needed INTEGER;
    v_total_available INTEGER;
BEGIN
    -- Loop through each demand item
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_line_items)
    LOOP
        v_sku_id := (v_item->>'sku_id')::UUID;
        v_needed_qty := (v_item->>'quantity')::INTEGER;
        v_remaining_needed := v_needed_qty;

        -- 1. Check total available unexpired stock for this SKU
        SELECT COALESCE(SUM(remaining_quantity), 0)
        INTO v_total_available
        FROM public.inventory_batches
        WHERE tenant_id = p_tenant_id
          AND sku_id = v_sku_id
          AND status = 'active'
          AND expiry_date >= CURRENT_DATE;

        -- Strict inventory check
        IF v_total_available < v_needed_qty THEN
            RAISE EXCEPTION 'Insufficient inventory for SKU %: Needed %, Available %', v_sku_id, v_needed_qty, v_total_available;
        END IF;

        -- 2. Fetch eligible batches in FIFO order
        -- ORDER BY expiry_date ASC (soonest first), then created_at ASC (oldest first)
        FOR v_batch IN 
            SELECT * FROM public.inventory_batches
            WHERE tenant_id = p_tenant_id
              AND sku_id = v_sku_id
              AND status = 'active'
              AND remaining_quantity > 0
              AND expiry_date >= CURRENT_DATE
            ORDER BY expiry_date ASC, created_at ASC
            FOR UPDATE -- Lock the batches to prevent concurrent double-booking
        LOOP
            EXIT WHEN v_remaining_needed <= 0;

            v_allocated_qty := LEAST(v_batch.remaining_quantity, v_remaining_needed);

            -- 3. Record the allocation
            INSERT INTO public.inventory_allocations (
                tenant_id,
                dispatch_run_id,
                sku_id,
                batch_id,
                allocated_quantity
            ) VALUES (
                p_tenant_id,
                p_dispatch_run_id,
                v_sku_id,
                v_batch.id,
                v_allocated_qty
            );

            -- 4. Deduct from batch
            UPDATE public.inventory_batches
            SET remaining_quantity = remaining_quantity - v_allocated_qty,
                status = CASE WHEN (remaining_quantity - v_allocated_qty) = 0 THEN 'depleted' ELSE 'active' END,
                updated_at = now()
            WHERE id = v_batch.id;

            v_remaining_needed := v_remaining_needed - v_allocated_qty;
        END LOOP;
    END FOR;

    -- Return all allocations for this run
    RETURN QUERY 
    SELECT * FROM public.inventory_allocations 
    WHERE public.inventory_allocations.dispatch_run_id = p_dispatch_run_id 
      AND public.inventory_allocations.tenant_id = p_tenant_id;
END;
$$;
