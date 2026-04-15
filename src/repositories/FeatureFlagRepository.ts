import { supabase } from '../lib/supabase';
import { FeatureFlag } from '../types';

export class FeatureFlagRepository {

    async upsert(tenantId: string, flagKey: string, flagValue: boolean): Promise<FeatureFlag> {
        const { data, error } = await supabase
            .from('feature_flags')
            .upsert(
                {
                    tenant_id: tenantId,
                    flag_key: flagKey,
                    flag_value: flagValue,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'tenant_id,flag_key' }
            )
            .select()
            .single();

        if (error) throw error;
        return data as FeatureFlag;
    }

    async findAll(tenantId: string): Promise<FeatureFlag[]> {
        const { data, error } = await supabase
            .from('feature_flags')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as FeatureFlag[];
    }

    async findByKey(tenantId: string, flagKey: string): Promise<FeatureFlag | null> {
        const { data, error } = await supabase
            .from('feature_flags')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('flag_key', flagKey)
            .single();

        if (error) return null;
        return data as FeatureFlag;
    }
}
