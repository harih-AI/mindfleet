-- ==========================================
-- MindFleet Core: Batch Invoice Transactional RPC
-- ==========================================

CREATE OR REPLACE FUNCTION public.save_batch_invoices(
    p_tenant_id UUID,
    p_dispatch_run_id UUID,
    p_invoices JSONB -- Array of {shop_id, invoice_number, total_amount, items: [{sku_id, quantity, unit_price, line_total}]}
) RETURNS INTEGER AS $$
DECLARE
    v_invoice_record JSONB;
    v_item JSONB;
    v_invoice_id UUID;
    v_generated_count INTEGER := 0;
BEGIN
    FOR v_invoice_record IN SELECT * FROM jsonb_array_elements(p_invoices) LOOP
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
            (v_invoice_record->>'shop_id')::UUID,
            p_dispatch_run_id,
            v_invoice_record->>'invoice_number',
            (v_invoice_record->>'total_amount')::NUMERIC,
            'generated'
        ) RETURNING id INTO v_invoice_id;

        -- 2. Insert Line Items
        FOR v_item IN SELECT * FROM jsonb_array_elements(v_invoice_record->'items') LOOP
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
                (v_item->>'sku_id')::UUID,
                (v_item->>'quantity')::INTEGER,
                (v_item->>'unit_price')::NUMERIC,
                (v_item->>'line_total')::NUMERIC
            );
        END LOOP;

        v_generated_count := v_generated_count + 1;
    END LOOP;

    RETURN v_generated_count;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Batch invoice persistence failed: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant permissions for PostgREST
GRANT EXECUTE ON FUNCTION public.save_batch_invoices(UUID, UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_batch_invoices(UUID, UUID, JSONB) TO service_role;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
