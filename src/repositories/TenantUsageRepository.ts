import { supabase } from '../lib/supabase';
import { TenantUsageMetric } from '../types';

export class TenantUsageRepository {
    
    /**
     * Atomically increments a usage counter for a tenant.
     */
    async increment(tenantId: string, metricKey: string, incrementBy: number = 1): Promise<void> {
        const { error } = await supabase.rpc('increment_tenant_usage', {
            t_id: tenantId,
            m_key: metricKey,
            inc_val: incrementBy
        });

        if (error) {
            console.error(`[Telemetry Error] Failed to increment ${metricKey}:`, error.message);
        }
    }

    /**
     * Retrieves all usage metrics for a specific tenant.
     */
    async findByTenantId(tenantId: string): Promise<TenantUsageMetric[]> {
        const { data, error } = await supabase
            .from('tenant_usage_counters')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) {
            console.error(`[Telemetry Error] Failed to fetch metrics for ${tenantId}:`, error.message);
            return [];
        }

        return data as TenantUsageMetric[];
    }
}
