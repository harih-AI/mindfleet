import { supabase as supabaseAdmin } from '../lib/supabase';

export interface TenantPlanState {
    id: string;
    tenant_id: string;
    plan_name: string;
    monthly_token_limit: number;
    daily_token_limit: number;
    updated_at: string;
}

export class TenantPlanRepository {
    async findByTenantId(tenantId: string): Promise<TenantPlanState | null> {
        const { data, error } = await supabaseAdmin
            .from('tenant_plan_state')
            .select('*')
            .eq('tenant_id', tenantId)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null; // Not found
            throw new Error(`Failed to fetch tenant plan: ${error.message}`);
        }

        return data as TenantPlanState;
    }
}
