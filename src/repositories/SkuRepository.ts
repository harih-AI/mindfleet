import { supabase } from '../lib/supabase';
import { Sku } from '../types';

export class SkuRepository {
    async create(sku: Partial<Sku> & { tenant_id: string; name: string; uom: 'L' | 'ML' | 'KG' | 'G' | 'PCS' }): Promise<Sku> {
        const { data, error } = await supabase
            .from('skus')
            .insert({
                ...sku,
                is_active: sku.is_active ?? true,
                is_perishable: sku.is_perishable ?? true
            })
            .select()
            .single();

        if (error) throw error;
        return data as Sku;
    }

    async findByTenantId(tenantId: string): Promise<Sku[]> {
        const { data, error } = await supabase
            .from('skus')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as Sku[];
    }

    async bulkUpsert(tenantId: string, products: any[]): Promise<void> {
        if (!products || products.length === 0) return;

        // 1. Fetch existing products for this tenant to get their IDs
        const { data: existingSkus, error: fetchError } = await supabase
            .from('skus')
            .select('id, sku_code')
            .eq('tenant_id', tenantId);

        if (fetchError) throw fetchError;

        const existingMap = new Map((existingSkus || []).map(s => [s.sku_code, s.id]));

        // 2. Map incoming products to rows
        const rows = products.map(p => {
            const name = p.name || p['Product Name'] || 'Unnamed Product';
            const skuCode = p.sku_code
                || p.skuCode
                || name.toUpperCase().replace(/\s+/g, '_').substring(0, 50);

            // Parse UOM
            let uom: 'L' | 'ML' | 'KG' | 'G' | 'PCS' = 'PCS';
            const rawUom = (p.uom || p.unitSize || 'PCS').toUpperCase();
            if (rawUom.includes('ML')) uom = 'ML';
            else if (rawUom.includes('L')) uom = 'L';
            else if (rawUom.includes('KG')) uom = 'KG';
            else if (rawUom.includes('G')) uom = 'G';

            const existingId = existingMap.get(skuCode);

            const row: any = {
                tenant_id: tenantId,
                sku_code: skuCode,
                name: name,
                uom: uom,
                pack_size: parseFloat(p.packSize || p.unitSize || '1'),
                is_active: true,
                is_perishable: p.is_perishable ?? true,
                shelf_life_days: p.shelf_life_days || 7
            };

            // ONLY provide ID if it exists (Fixes the 23502 not-null error for new records)
            if (existingId) {
                row.id = existingId;
            }

            return row;
        });

        // 3. Perform Upsert
        const { error } = await supabase
            .from('skus')
            .upsert(rows);

        if (error) throw error;
    }
}
