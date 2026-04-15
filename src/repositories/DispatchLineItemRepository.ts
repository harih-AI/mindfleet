import { supabase } from '../lib/supabase';
import { DispatchLineItem } from '../types';

export class DispatchLineItemRepository {
    async createMany(items: Omit<DispatchLineItem, 'id' | 'created_at' | 'updated_at'>[]): Promise<void> {
        const { error } = await supabase
            .from('dispatch_line_items')
            .insert(items);

        if (error) {
            throw new Error(`Failed to save dispatch line items: ${error.message}`);
        }
    }

    async deleteByRunId(tenantId: string, runId: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_line_items')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to delete dispatch line items: ${error.message}`);
        }
    }

    async findByRunId(tenantId: string, runId: string): Promise<DispatchLineItem[]> {
        const { data, error } = await supabase
            .from('dispatch_line_items')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) return [];
        return (data ?? []) as DispatchLineItem[];
    }
}
