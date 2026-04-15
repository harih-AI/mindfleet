import { supabase } from '../lib/supabase';
import { TenantSettings } from '../types';

export class TenantSettingsRepository {
    async create(settings: {
        tenant_id: string;
        dispatch_policy?: Record<string, any>;
        feature_flags?: Record<string, any>;
        settings?: Record<string, any>;
    }): Promise<TenantSettings> {
        const { data, error } = await supabase
            .from('tenant_settings')
            .insert({
                ...settings,
                settings: settings.settings || {}
            })
            .select()
            .single();

        if (error) throw error;
        return data as TenantSettings;
    }

    async findByTenantId(tenantId: string): Promise<TenantSettings | null> {
        const { data, error } = await supabase
            .from('tenant_settings')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error || !data || data.length === 0) return null;
        return data[0] as TenantSettings;
    }

    async update(tenantId: string, updates: any): Promise<TenantSettings> {
        const existing = await this.findByTenantId(tenantId);
        if (existing) {
            const { data, error } = await supabase
                .from('tenant_settings')
                .update(updates)
                .eq('tenant_id', tenantId)
                .select();
            if (error) throw error;
            return data[0] as TenantSettings;
        } else {
            return this.create({ tenant_id: tenantId, ...updates });
        }
    }
}
