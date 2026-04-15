import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIPromptLog } from '../types';

export class AIPromptLogsRepository {
    async log(auditLog: Omit<AIPromptLog, 'id' | 'created_at'>): Promise<void> {
        const { error } = await supabaseAdmin
            .from('ai_prompt_logs')
            .insert([auditLog]);

        if (error) {
            console.error('Failed to persist AI prompt log:', error);
            throw new Error(`Audit logging failed: ${error.message}`);
        }
    }

    async findByTenantId(tenantId: string, limit: number = 50): Promise<AIPromptLog[]> {
        const { data, error } = await supabaseAdmin
            .from('ai_prompt_logs')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            throw new Error(`Failed to fetch prompt logs: ${error.message}`);
        }

        return data as AIPromptLog[];
    }
}
