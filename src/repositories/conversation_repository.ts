import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIConversationMessage } from '../types';

export class ConversationRepository {
    async storeMessage(message: Omit<AIConversationMessage, 'id' | 'created_at'>): Promise<AIConversationMessage> {
        const { data, error } = await supabaseAdmin
            .from('ai_conversations')
            .insert([message])
            .select('*')
            .single();

        if (error) {
            console.error('Failed to store conversation message:', error);
            throw new Error(`Message storage failed: ${error.message}`);
        }

        return data as AIConversationMessage;
    }

    async getHistory(conversationId: string, tenantId: string): Promise<AIConversationMessage[]> {
        const { data, error } = await supabaseAdmin
            .from('ai_conversations')
            .select('*')
            .eq('conversation_id', conversationId)
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: true });

        if (error) {
            throw new Error(`Failed to retrieve conversation history: ${error.message}`);
        }

        return data as AIConversationMessage[];
    }

    async getOldMessages(days: number): Promise<AIConversationMessage[]> {
        const threshold = new Date();
        threshold.setDate(threshold.getDate() - days);

        const { data, error } = await supabaseAdmin
            .from('ai_conversations')
            .select('*')
            .lt('created_at', threshold.toISOString());

        if (error) {
            throw new Error(`Failed to fetch old messages: ${error.message}`);
        }

        return data as AIConversationMessage[];
    }

    async deleteMessagesByIds(ids: string[]): Promise<void> {
        if (ids.length === 0) return;

        const { error } = await supabaseAdmin
            .from('ai_conversations')
            .delete()
            .in('id', ids);

        if (error) {
            throw new Error(`Failed to delete messages: ${error.message}`);
        }
    }
}
