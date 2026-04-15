import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIUsage } from '../types';

export class AIUsageRepository {
    async recordUsage(usage: Omit<AIUsage, 'id' | 'created_at'>): Promise<AIUsage> {
        const { data, error } = await supabaseAdmin
            .from('ai_usage')
            .insert([usage])
            .select('*')
            .single();

        if (error) {
            console.error('Failed to log AI usage to DB:', error);
            throw new Error(`Usage persistence failed: ${error.message}`);
        }

        return data as AIUsage;
    }

    async getTenantUsageStats(tenantId: string): Promise<{ total_tokens: number, requests: number, total_cost: number }> {
        const { data, error, count } = await supabaseAdmin
            .from('ai_usage')
            .select('total_tokens, request_cost', { count: 'exact' })
            .eq('tenant_id', tenantId);

        if (error) {
            throw new Error(`Failed to retrieve usage stats: ${error.message}`);
        }

        const totalTokens = (data || []).reduce((sum: number, record: any) => sum + (record.total_tokens || 0), 0);
        const totalCost = (data || []).reduce((sum: number, record: any) => sum + (Number(record.request_cost) || 0), 0);

        return {
            total_tokens: totalTokens,
            requests: count || 0,
            total_cost: totalCost
        };
    }

    async getMonthlyUsageStats(tenantId: string): Promise<number> {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { data, error } = await supabaseAdmin
            .from('ai_usage')
            .select('total_tokens')
            .eq('tenant_id', tenantId)
            .gte('created_at', startOfMonth.toISOString());

        if (error) {
            throw new Error(`Failed to retrieve monthly usage: ${error.message}`);
        }

        return (data || []).reduce((sum: number, record: any) => sum + (record.total_tokens || 0), 0);
    }

    async findRecentByTenant(tenantId: string, limit: number = 50): Promise<AIUsage[]> {
        const { data, error } = await supabaseAdmin
            .from('ai_usage')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            throw new Error(`Failed to fetch recent usage: ${error.message}`);
        }

        return data as AIUsage[];
    }

    async aggregateMonthlyUsage(): Promise<any[]> {
        const { data, error } = await supabaseAdmin
            .rpc('aggregate_ai_usage_monthly');

        if (error) {
            // Fallback to manual aggregation if RPC is missing
            const { data: rawData, error: viewError } = await supabaseAdmin
                .from('ai_usage')
                .select('tenant_id, prompt_tokens, completion_tokens, total_tokens, request_cost, created_at');

            if (viewError) {
                throw new Error(`Failed to aggregate monthly usage: ${viewError.message}`);
            }

            const aggregated = (rawData || []).reduce((acc: any, curr: any) => {
                const month = curr.created_at.substring(0, 7) + '-01'; // YYYY-MM-01
                const key = `${curr.tenant_id}_${month}`;
                if (!acc[key]) {
                    acc[key] = {
                        tenant_id: curr.tenant_id,
                        usage_month: month,
                        total_requests: 0,
                        prompt_tokens: 0,
                        completion_tokens: 0,
                        total_tokens: 0
                    };
                }
                acc[key].total_requests += 1;
                acc[key].prompt_tokens += curr.prompt_tokens;
                acc[key].completion_tokens += curr.completion_tokens;
                acc[key].total_tokens += curr.total_tokens;
                acc[key].total_cost = (acc[key].total_cost || 0) + (Number(curr.request_cost) || 0);
                return acc;
            }, {});

            return Object.values(aggregated);
        }

        return data;
    }
}
