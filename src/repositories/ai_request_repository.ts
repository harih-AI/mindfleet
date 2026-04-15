import { supabase as supabaseAdmin } from '../lib/supabase';

export interface AIRequestLog {
    id: string;
    tenant_id: string;
    user_id: string;
    idempotency_key: string;
    request_hash: string;
    response_payload: any | null;
    status: 'processing' | 'completed' | 'failed';
    created_at: string;
}

export class AIRequestRepository {
    async findByIdempotencyKey(tenantId: string, key: string): Promise<AIRequestLog | null> {
        const { data, error } = await supabaseAdmin
            .from('ai_request_log')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('idempotency_key', key)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "No rows found"
            throw new Error(`Failed to find idempotency key: ${error.message}`);
        }

        return data as AIRequestLog | null;
    }

    async createLog(log: Omit<AIRequestLog, 'id' | 'created_at'>): Promise<AIRequestLog> {
        const { data, error } = await supabaseAdmin
            .from('ai_request_log')
            .insert([log])
            .select('*')
            .single();

        if (error) {
            throw new Error(`Failed to create AI request log: ${error.message}`);
        }

        return data as AIRequestLog;
    }

    async updateLog(id: string, updates: Partial<AIRequestLog>): Promise<void> {
        const { error } = await supabaseAdmin
            .from('ai_request_log')
            .update(updates)
            .eq('id', id);

        if (error) {
            throw new Error(`Failed to update AI request log: ${error.message}`);
        }
    }
}
