import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIPrompt } from '../types';

export class PromptRepository {
    async findLatestActive(promptName: string, tenantId: string | null): Promise<AIPrompt | null> {
        let query = supabaseAdmin
            .from('ai_prompts')
            .select('*')
            .eq('prompt_name', promptName)
            .eq('is_active', true);

        if (tenantId) {
            query = query.eq('tenant_id', tenantId);
        } else {
            query = query.is('tenant_id', null);
        }

        const { data, error } = await query
            .order('prompt_version', { ascending: false })
            .limit(1)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null;
            throw new Error(`Failed to fetch latest active prompt: ${error.message}`);
        }

        return data as AIPrompt;
    }

    async findVersions(promptName: string, tenantId: string | null): Promise<AIPrompt[]> {
        let query = supabaseAdmin
            .from('ai_prompts')
            .select('*')
            .eq('prompt_name', promptName);

        if (tenantId) {
            query = query.eq('tenant_id', tenantId);
        } else {
            query = query.is('tenant_id', null);
        }

        const { data, error } = await query
            .order('prompt_version', { ascending: false });

        if (error) {
            throw new Error(`Failed to fetch prompt versions: ${error.message}`);
        }

        return data as AIPrompt[];
    }

    async getMaxVersion(promptName: string, tenantId: string | null): Promise<number> {
        let query = supabaseAdmin
            .from('ai_prompts')
            .select('prompt_version');

        query = query.eq('prompt_name', promptName);
        if (tenantId) {
            query = query.eq('tenant_id', tenantId);
        } else {
            query = query.is('tenant_id', null);
        }

        const { data, error } = await query
            .order('prompt_version', { ascending: false })
            .limit(1)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return 0;
            throw new Error(`Failed to fetch max prompt version: ${error.message}`);
        }

        return data.prompt_version;
    }

    async createVersion(prompt: Omit<AIPrompt, 'id' | 'created_at'>): Promise<AIPrompt> {
        const { data, error } = await supabaseAdmin
            .from('ai_prompts')
            .insert([prompt])
            .select('*')
            .single();

        if (error) {
            throw new Error(`Failed to create prompt version: ${error.message}`);
        }

        return data as AIPrompt;
    }

    async deactivateOlderVersions(promptName: string, tenantId: string | null, exceptVersion: number): Promise<void> {
        let query = supabaseAdmin
            .from('ai_prompts')
            .update({ is_active: false })
            .eq('prompt_name', promptName)
            .neq('prompt_version', exceptVersion);

        if (tenantId) {
            query = query.eq('tenant_id', tenantId);
        } else {
            query = query.is('tenant_id', null);
        }

        const { error } = await query;

        if (error) {
            throw new Error(`Failed to deactivate older prompt versions: ${error.message}`);
        }
    }
}
