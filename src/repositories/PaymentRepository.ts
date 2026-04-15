import { supabase } from '../lib/supabase';
import { Payment } from '../types';

export class PaymentRepository {
    async recordPayment(
        tenantId: string,
        userId: string,
        invoiceId: string,
        amount: number,
        method: string,
        reference?: string
    ): Promise<any> {
        const { data, error } = await supabase
            .rpc('record_invoice_payment', {
                p_tenant_id: tenantId,
                p_user_id: userId,
                p_invoice_id: invoiceId,
                p_payment_amount: amount,
                p_payment_method: method,
                p_payment_reference: reference
            });

        if (error) {
            throw new Error(`Payment recording failed: ${error.message}`);
        }

        return data;
    }

    async findByInvoiceId(tenantId: string, invoiceId: string): Promise<Payment[]> {
        const { data, error } = await supabase
            .from('payments')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('invoice_id', invoiceId);

        if (error) return [];
        return (data || []) as Payment[];
    }

    async findByTenantId(tenantId: string): Promise<Payment[]> {
        const { data, error } = await supabase
            .from('payments')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('payment_date', { ascending: false });

        if (error) return [];
        return (data || []) as Payment[];
    }

    async findById(tenantId: string, id: string): Promise<Payment | null> {
        const { data, error } = await supabase
            .from('payments')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .single();

        if (error) return null;
        return data as Payment;
    }

    async findByShopId(tenantId: string, shopId: string): Promise<Payment[]> {
        const { data, error } = await supabase
            .from('payments')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('shop_id', shopId)
            .order('payment_date', { ascending: false });

        if (error) return [];
        return (data || []) as Payment[];
    }
}
