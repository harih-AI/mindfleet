import { supabase } from '../lib/supabase';
import { InvoiceLineItem } from '../types';

export class InvoiceLineItemRepository {
    async createMany(items: Omit<InvoiceLineItem, 'id' | 'created_at'>[]): Promise<InvoiceLineItem[]> {
        const { data, error } = await supabase
            .from('invoice_line_items')
            .insert(items)
            .select();

        if (error) {
            throw new Error(`Failed to create invoice line items: ${error.message}`);
        }

        return (data || []) as InvoiceLineItem[];
    }

    async findByInvoiceId(tenantId: string, invoiceId: string): Promise<InvoiceLineItem[]> {
        const { data, error } = await supabase
            .from('invoice_line_items')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('invoice_id', invoiceId);

        if (error) {
            throw new Error(`Failed to fetch line items for invoice ${invoiceId}: ${error.message}`);
        }

        return (data || []) as InvoiceLineItem[];
    }
}
