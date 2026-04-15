-- ==========================================
-- MindFleet Core: Payment Recording Schema
-- ==========================================

DO $$ 
BEGIN
    -- 1. Patch invoices table with payment tracking columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='invoices' AND column_name='paid_amount') THEN
        ALTER TABLE public.invoices ADD COLUMN paid_amount NUMERIC NOT NULL DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='invoices' AND column_name='payment_status') THEN
        ALTER TABLE public.invoices ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid'; -- unpaid, partial, paid
    END IF;

    -- 2. Create payments table
    CREATE TABLE IF NOT EXISTS public.payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
        invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
        payment_amount NUMERIC NOT NULL CHECK (payment_amount > 0),
        payment_method TEXT NOT NULL,
        payment_reference TEXT,
        payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
        created_by UUID,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- 3. Enable RLS
    ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

    -- 4. RLS Policy
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'payments_isolation') THEN
        CREATE POLICY payments_isolation ON public.payments 
        FOR ALL USING (tenant_id = auth_utils.get_current_tenant_id());
    END IF;

    -- 5. Indexes
    CREATE INDEX IF NOT EXISTS idx_payments_invoice ON public.payments(tenant_id, invoice_id);

END $$;

-- 6. Transactional RPC for Recording Payment
CREATE OR REPLACE FUNCTION public.record_invoice_payment(
    p_tenant_id UUID,
    p_user_id UUID,
    p_invoice_id UUID,
    p_payment_amount NUMERIC,
    p_payment_method TEXT,
    p_payment_reference TEXT
) RETURNS JSONB AS $$
DECLARE
    v_total_amount NUMERIC;
    v_new_paid_amount NUMERIC;
    v_status TEXT;
    v_payment_id UUID;
BEGIN
    -- 1. Lock and Fetch Invoice
    SELECT total_amount, paid_amount INTO v_total_amount, v_new_paid_amount
    FROM public.invoices
    WHERE id = p_invoice_id AND tenant_id = p_tenant_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice % not found for tenant %', p_invoice_id, p_tenant_id;
    END IF;

    -- 2. Validate Overpayment
    v_new_paid_amount := v_new_paid_amount + p_payment_amount;
    
    -- Optional: Comment out the check if you want to allow overpayments 
    -- but according to spec we handle "overpayment attempt" error.
    IF v_new_paid_amount > v_total_amount THEN
        RAISE EXCEPTION 'Payment exceeds invoice balance. Total: %, Already Paid: %, New Payment: %', 
            v_total_amount, (v_new_paid_amount - p_payment_amount), p_payment_amount;
    END IF;

    -- 3. Determine Payment Status
    IF v_new_paid_amount >= v_total_amount THEN
        v_status := 'paid';
    ELSIF v_new_paid_amount > 0 THEN
        v_status := 'partial';
    ELSE
        v_status := 'unpaid';
    END IF;

    -- 4. Record Payment
    INSERT INTO public.payments (
        tenant_id,
        invoice_id,
        payment_amount,
        payment_method,
        payment_reference,
        created_by
    ) VALUES (
        p_tenant_id,
        p_invoice_id,
        p_payment_amount,
        p_payment_method,
        p_payment_reference,
        p_user_id
    ) RETURNING id INTO v_payment_id;

    -- 5. Update Invoice
    UPDATE public.invoices
    SET paid_amount = v_new_paid_amount,
        payment_status = v_status
    WHERE id = p_invoice_id;

    RETURN jsonb_build_object(
        'payment_id', v_payment_id,
        'invoice_id', p_invoice_id,
        'payment_status', v_status,
        'paid_amount', v_new_paid_amount
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(UUID, UUID, UUID, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(UUID, UUID, UUID, NUMERIC, TEXT, TEXT) TO service_role;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
