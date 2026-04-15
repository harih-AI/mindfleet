import { supabase } from '../lib/supabase';
import { UsageCounter } from '../types';

export class UsageCounterRepository {
    async create(counter: {
        tenant_id: string;
        shops_count?: number;
        vehicles_count?: number;
        dispatch_runs?: number;
    }): Promise<UsageCounter> {
        const { data, error } = await supabase
            .from('usage_counters')
            .insert({
                ...counter,
                shops_count: counter.shops_count || 0,
                vehicles_count: counter.vehicles_count || 0,
                dispatch_runs: counter.dispatch_runs || 0
            })
            .select();

        if (error) throw error;
        return data[0] as UsageCounter;
    }

    async upsert(counter: {
        tenant_id: string;
        shops_count?: number;
        vehicles_count?: number;
        dispatch_runs?: number;
    }): Promise<UsageCounter> {
        const existing = await this.findByTenantId(counter.tenant_id);
        if (existing) {
            const { data, error } = await supabase
                .from('usage_counters')
                .update({
                    shops_count: counter.shops_count ?? existing.shops_count,
                    vehicles_count: counter.vehicles_count ?? existing.vehicles_count,
                    dispatch_runs: counter.dispatch_runs ?? existing.dispatch_runs
                })
                .eq('tenant_id', counter.tenant_id)
                .select();
            if (error) throw error;
            return data[0] as UsageCounter;
        } else {
            return this.create(counter);
        }
    }

    async findByTenantId(tenantId: string): Promise<UsageCounter | null> {
        const { data, error } = await supabase
            .from('usage_counters')
            .select('*')
            .eq('tenant_id', tenantId)
            .single();

        if (error) return null;
        return data as UsageCounter;
    }
}
