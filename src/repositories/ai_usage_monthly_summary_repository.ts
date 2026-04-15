import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIUsageMonthlySummary } from '../types';

export class AIUsageMonthlySummaryRepository {
    async upsert(summary: Omit<AIUsageMonthlySummary, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
        const { error } = await supabaseAdmin
            .from('ai_usage_monthly_summary')
            .upsert(
                {
                    ...summary,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'tenant_id,usage_month' }
            );

        if (error) {
            console.error('Failed to upsert monthly summary:', error);
            throw new Error(`Summary persistence failed: ${error.message}`);
        }
    }

    async findByTenantId(tenantId: string): Promise<AIUsageMonthlySummary[]> {
        const { data, error } = await supabaseAdmin
            .from('ai_usage_monthly_summary')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('usage_month', { ascending: false });

        if (error) {
            throw new Error(`Failed to fetch monthly summaries: ${error.message}`);
        }

        return data as AIUsageMonthlySummary[];
    }
}
