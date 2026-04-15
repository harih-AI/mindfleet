import { supabase } from '../lib/supabase';
import { InventoryBatch } from '../types';

export class InventoryBatchRepository {
    async create(batch: Omit<InventoryBatch, 'id' | 'created_at' | 'updated_at' | 'status' | 'remaining_quantity'>): Promise<InventoryBatch> {
        const { data, error } = await supabase
            .from('inventory_batches')
            .insert({
                ...batch,
                remaining_quantity: batch.quantity,
                status: 'active'
            })
            .select()
            .single();

        if (error) throw new Error(`Failed to create inventory batch: ${error.message}`);
        return data as InventoryBatch;
    }

    async findFIFOAvailable(tenantId: string, skuId: string, warehouseId: string): Promise<InventoryBatch[]> {
        const today = new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
            .from('inventory_batches')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('warehouse_id', warehouseId)
            .eq('sku_id', skuId)
            .eq('status', 'active')
            .gt('remaining_quantity', 0)
            .gte('expiry_date', today)
            .order('expiry_date', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) throw new Error(`Failed to fetch FIFO batches: ${error.message}`);
        return data as InventoryBatch[];
    }

    async updateRemainingQuantity(batchId: string, newQuantity: number): Promise<void> {
        const status = newQuantity === 0 ? 'depleted' : 'active';
        
        const { error } = await supabase
            .from('inventory_batches')
            .update({ 
                remaining_quantity: newQuantity,
                status 
            })
            .eq('id', batchId);

        if (error) throw new Error(`Failed to update batch quantity: ${error.message}`);
    }

    async findById(tenantId: string, batchId: string): Promise<InventoryBatch | null> {
        const { data, error } = await supabase
            .from('inventory_batches')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', batchId)
            .single();

        if (error) return null;
        return data as InventoryBatch;
    }

    async getAvailableStockBySKUs(tenantId: string, skuIds: string[]): Promise<Record<string, number>> {
        const today = new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
            .from('inventory_batches')
            .select('sku_id, remaining_quantity')
            .eq('tenant_id', tenantId)
            .in('sku_id', skuIds)
            .eq('status', 'active')
            .gte('expiry_date', today);

        if (error) throw new Error(`Failed to sum inventory: ${error.message}`);

        const summary: Record<string, number> = {};
        skuIds.forEach(skuId => summary[skuId] = 0);

        (data || []).forEach((row: any) => {
            summary[row.sku_id] = (summary[row.sku_id] || 0) + row.remaining_quantity;
        });

        return summary;
    }

    async findByTenantId(tenantId: string): Promise<any[]> {
        const { data, error } = await supabase
            .from('inventory_batches')
            .select(`
                *,
                skus(
                    id,
                    name,
                    sku_code
                )
            `)
            .eq('tenant_id', tenantId);

        if (error) {
            console.error('[InventoryBatchRepository] findByTenantId error:', error);
            return [];
        }
        return data || [];
    }

    async update(tenantId: string, id: string, batch: Partial<InventoryBatch>): Promise<InventoryBatch> {
        const { data, error } = await supabase
            .from('inventory_batches')
            .update(batch)
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as InventoryBatch;
    }

    async delete(tenantId: string, id: string): Promise<void> {
        const { error } = await supabase
            .from('inventory_batches')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('id', id);

        if (error) throw error;
    }
}
