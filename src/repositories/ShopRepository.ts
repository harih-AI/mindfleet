import { supabase } from '../lib/supabase';
import { Shop } from '../types';

export class ShopRepository {
    async create(shop: {
        tenant_id: string;
        name: string;
        registry_initialized?: boolean;
        geo_lat?: number;
        geo_lng?: number;
        address?: string;
        phone?: string;
        cadence?: string | null;
    }): Promise<Shop> {
        const { data, error } = await supabase
            .from('shops')
            .insert({
                ...shop,
                registry_initialized: shop.registry_initialized ?? false,
                geo_lat: shop.geo_lat ?? 0,
                geo_lng: shop.geo_lng ?? 0,
                cadence: shop.cadence ?? 'daily',
                address: shop.address || 'Registry Placeholder'
            })
            .select()
            .single();

        if (error) throw error;
        return data as Shop;
    }

    async findByTenantId(tenantId: string): Promise<Shop[]> {
        const { data, error } = await supabase
            .from('shops')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as Shop[];
    }

    async bulkUpsert(tenantId: string, shops: any[]): Promise<void> {
        // 1. Get existing shops for this tenant
        const { data: existingShops, error: fetchError } = await supabase
            .from('shops')
            .select('id, name')
            .eq('tenant_id', tenantId);

        if (fetchError) throw fetchError;

        const existingMap = new Map((existingShops || []).map(s => [s.name, s.id]));

        const toInsert = [];
        const toUpdate = [];

        for (const s of shops) {
            const row = {
                tenant_id: tenantId,
                // Handle multiple naming conventions from UI/CSV/Mocks
                name: s.name || s.shopName || s.identifier || 'Unnamed Shop',
                address: s.address || s.operationalArea || '',
                phone: s.phone || s.contactNumber || s.primaryContact || null,
                // Allow coordinates if they exist, otherwise default to 0.0 (unverified)
                geo_lat: parseFloat(s.lat || s.geo_lat || 0.0),
                geo_lng: parseFloat(s.lng || s.geo_lng || 0.0),
                geo_precision: (s.geo_precision || 'UNKNOWN') as any,
                status: (s.status || 'ACTIVE') as any,
                cadence: s.cadence || s.deliveryCadence || 'daily'
            };

            if (existingMap.has(row.name)) {
                toUpdate.push({ id: existingMap.get(row.name), ...row });
            } else {
                toInsert.push(row);
            }
        }

        // 2. Perform Batch Actions
        if (toInsert.length > 0) {
            const { error: insertError } = await supabase.from('shops').insert(toInsert);
            if (insertError) throw insertError;
        }

        if (toUpdate.length > 0) {
            const { error: updateError } = await supabase.from('shops').upsert(toUpdate);
            if (updateError) throw updateError;
        }
    }

    async findById(tenantId: string, shopId: string): Promise<Shop | null> {
        const { data, error } = await supabase
            .from('shops')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', shopId)
            .single();

        if (error) return null;
        return data as Shop;
    }

    async update(tenantId: string, shopId: string, updates: Partial<Shop>): Promise<Shop> {
        const { data, error } = await supabase
            .from('shops')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('tenant_id', tenantId)
            .eq('id', shopId)
            .select()
            .single();

        if (error) throw error;
        return data as Shop;
    }

    async findByIds(tenantId: string, shopIds: string[]): Promise<Shop[]> {
        const { data, error } = await supabase
            .from('shops')
            .select('*')
            .eq('tenant_id', tenantId)
            .in('id', shopIds);

        if (error) return [];
        return data as Shop[];
    }

    async delete(tenantId: string, shopId: string): Promise<void> {
        const { error } = await supabase
            .from('shops')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('id', shopId);

        if (error) throw error;
    }
}
