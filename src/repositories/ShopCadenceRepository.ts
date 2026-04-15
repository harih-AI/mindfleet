import { supabase } from '../lib/supabase';
import { ShopCadence } from '../types';

export class ShopCadenceRepository {
    async findByTenantId(tenantId: string): Promise<ShopCadence[]> {
        const { data, error } = await supabase
            .from('shop_cadence')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) throw error;
        return data as ShopCadence[];
    }

    async upsert(cadence: Omit<ShopCadence, 'id' | 'created_at' | 'updated_at'>): Promise<ShopCadence> {
        const { data, error } = await supabase
            .from('shop_cadence')
            .upsert(cadence)
            .select()
            .single();

        if (error) throw error;
        return data as ShopCadence;
    }
}
