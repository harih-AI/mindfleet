import { supabase } from '../lib/supabase';
import { TenantConfig } from '../types';

export class TenantConfigRepository {

    async upsert(tenantId: string, configKey: string, configValue: any): Promise<TenantConfig> {
        const { data, error } = await supabase
            .from('tenant_configs')
            .upsert(
                {
                    tenant_id: tenantId,
                    config_key: configKey,
                    config_value: configValue,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'tenant_id,config_key' }
            )
            .select()
            .single();

        if (error) throw error;
        return data as TenantConfig;
    }

    async findAll(tenantId: string): Promise<TenantConfig[]> {
        const { data, error } = await supabase
            .from('tenant_configs')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as TenantConfig[];
    }

    async findByKey(tenantId: string, configKey: string): Promise<TenantConfig | null> {
        const { data, error } = await supabase
            .from('tenant_configs')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('config_key', configKey)
            .single();

        if (error) return null;
        return data as TenantConfig;
    }

    async delete(tenantId: string, configKey: string): Promise<void> {
        const { error } = await supabase
            .from('tenant_configs')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('config_key', configKey);

        if (error) throw error;
    }
}
