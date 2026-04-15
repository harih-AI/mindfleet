import { supabase as supabaseAdmin } from '../lib/supabase';

export interface AIRequestLog {
    id?: string;
    tenant_id: string;
    user_id: string;
    request_id: string;
    prompt: string;
    response?: string;
    model: string;
    provider: string;
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    latency_ms?: number;
    status: string;
    created_at?: string;
}

export class AIRequestLogRepository {
    async create(log: AIRequestLog): Promise<AIRequestLog> {
        const { data, error } = await supabaseAdmin
            .from('ai_request_logs')
            .insert([log])
            .select('*')
            .single();

        if (error) {
            console.warn('[AI Request Log Repo] Failed to persist log:', error.message);
            // Non-blocking approach by not throwing exception as per spec
        }

        return data as AIRequestLog;
    }

    async findByTenant(tenantId: string, limit: number = 50): Promise<AIRequestLog[]> {
        const { data, error } = await supabaseAdmin
            .from('ai_request_logs')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            throw new Error(`Failed to fetch AI request logs: ${error.message}`);
        }

        return data as AIRequestLog[];
    }
}
