import { supabase } from '../lib/supabase';
import { Invoice } from '../types';

export class InvoiceRepository {
    async create(invoice: Omit<Invoice, 'id' | 'created_at'>): Promise<Invoice> {
        const { data, error } = await supabase
            .from('invoices')
            .insert(invoice)
            .select()
            .single();

        if (error) {
            throw new Error(`Failed to create invoice: ${error.message}`);
        }

        return data as Invoice;
    }

    async findById(tenantId: string, id: string): Promise<Invoice | null> {
        const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .single();

        if (error) return null;
        return data as Invoice;
    }

    async createTransactional(
        tenantId: string,
        shopId: string,
        runId: string,
        invoiceNumber: string,
        totalAmount: number,
        items: any[]
    ): Promise<string> {
        const { data, error } = await supabase
            .rpc('save_invoice_transactional', {
                p_tenant_id: tenantId,
                p_shop_id: shopId,
                p_dispatch_run_id: runId,
                p_invoice_number: invoiceNumber,
                p_total_amount: totalAmount,
                p_items: items
            });

        if (error) {
            throw new Error(`Failed to persist transactional invoice: ${error.message}`);
        }

        return data as string;
    }

    async createBatch(
        tenantId: string,
        runId: string,
        invoices: any[]
    ): Promise<number> {
        const { data, error } = await supabase
            .rpc('save_batch_invoices', {
                p_tenant_id: tenantId,
                p_dispatch_run_id: runId,
                p_invoices: invoices
            });

        if (error) {
            throw new Error(`Batch invoice persistence failed: ${error.message}`);
        }

        return data as number;
    }

    async findByRunId(tenantId: string, runId: string): Promise<Invoice[]> {
        const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to fetch invoices for run ${runId}: ${error.message}`);
        }

        return (data || []) as Invoice[];
    }

    async getLatestSequence(tenantId: string): Promise<number> {
        const { data, error } = await supabase
            .from('invoices')
            .select('invoice_number')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(1);

        if (error) return 0;
        if (!data || data.length === 0) return 0;

        // Extract sequence from INV-{tenant_id}-{sequence}
        const parts = data[0].invoice_number.split('-');
        const seq = parseInt(parts[parts.length - 1]);
        return isNaN(seq) ? 0 : seq;
    }

    async findByShopId(tenantId: string, shopId: string): Promise<Invoice[]> {
        const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('shop_id', shopId);

        if (error) {
            throw new Error(`Failed to fetch invoices for shop ${shopId}: ${error.message}`);
        }

        return (data || []) as Invoice[];
    }

    async findAll(tenantId: string): Promise<Invoice[]> {
        const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error(`Failed to fetch all invoices: ${error.message}`);
        }

        return (data || []) as Invoice[];
    }

    async updateStatus(tenantId: string, id: string, status: string): Promise<Invoice> {
        const { data, error } = await supabase
            .from('invoices')
            .update({ status: status.toLowerCase() })
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            throw new Error(`Failed to update invoice status: ${error.message}`);
        }

        return data as Invoice;
    }
}
