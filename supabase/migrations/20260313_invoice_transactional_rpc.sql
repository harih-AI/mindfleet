-- ==========================================
-- MindFleet Core: Invoice Transactional RPC
-- ==========================================

CREATE OR REPLACE FUNCTION public.save_invoice_transactional(
    p_tenant_id UUID,
    p_shop_id UUID,
    p_dispatch_run_id UUID,
    p_invoice_number TEXT,
    p_total_amount NUMERIC,
    p_items JSONB -- Array of {sku_id, quantity, unit_price, line_total}
) RETURNS UUID AS $$
DECLARE
    v_invoice_id UUID;
    v_item RECORD;
BEGIN
    -- 1. Insert Invoice Header
    INSERT INTO public.invoices (
        tenant_id,
        shop_id,
        dispatch_run_id,
        invoice_number,
        total_amount,
        status
    ) VALUES (
        p_tenant_id,
        p_shop_id,
        p_dispatch_run_id,
        p_invoice_number,
        p_total_amount,
        'generated'
    ) RETURNING id INTO v_invoice_id;

    -- 2. Insert Line Items
    FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(sku_id UUID, quantity INTEGER, unit_price NUMERIC, line_total NUMERIC) LOOP
        INSERT INTO public.invoice_line_items (
            tenant_id,
            invoice_id,
            sku_id,
            quantity,
            unit_price,
            line_total
        ) VALUES (
            p_tenant_id,
            v_invoice_id,
            v_item.sku_id,
            v_item.quantity,
            v_item.unit_price,
            v_item.line_total
        );
    END LOOP;

    RETURN v_invoice_id;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to persist invoice: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant permissions for PostgREST
GRANT EXECUTE ON FUNCTION public.save_invoice_transactional(UUID, UUID, UUID, TEXT, NUMERIC, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_invoice_transactional(UUID, UUID, UUID, TEXT, NUMERIC, JSONB) TO service_role;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
