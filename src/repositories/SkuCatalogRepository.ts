import { supabase } from '../lib/supabase';
import { SkuCatalog } from '../types';

export class SkuCatalogRepository {
    async findActiveByTenantId(tenantId: string): Promise<SkuCatalog[]> {
        const { data, error } = await supabase
            .from('skus')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('status', 'active');

        if (error) return [];
        return data as SkuCatalog[];
    }

    async findByIds(tenantId: string, ids: string[]): Promise<SkuCatalog[]> {
        const { data, error } = await supabase
            .from('sku_catalog')
            .select('*')
            .eq('tenant_id', tenantId)
            .in('id', ids);

        if (error) return [];
        return data as SkuCatalog[];
    }
}
