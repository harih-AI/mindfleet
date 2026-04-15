import { supabase } from '../lib/supabase';
import { InventoryAllocation } from '../types';

export class InventoryAllocationRepository {
    /**
     * Executes the atomic FIFO allocation RPC in the database.
     * This ensures the selection, update, and record creation happen in one transaction.
     */
    async executeFifoAllocation(
        tenantId: string,
        dispatchRunId: string,
        lineItems: Array<{ sku_id: string; quantity: number }>
    ): Promise<InventoryAllocation[]> {
        const { data, error } = await supabase.rpc('allocate_inventory_fifo', {
            p_tenant_id: tenantId,
            p_dispatch_run_id: dispatchRunId,
            p_line_items: lineItems
        });

        if (error) {
            // We parse specific error messages from the RPC if needed
            throw new Error(`Allocation failed: ${error.message}`);
        }

        return data as InventoryAllocation[];
    }

    async findByRunId(tenantId: string, dispatchRunId: string): Promise<InventoryAllocation[]> {
        const { data, error } = await supabase
            .from('inventory_allocations')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', dispatchRunId);

        if (error) throw error;
        return data as InventoryAllocation[];
    }
}
