import { supabase as supabaseAdmin } from '../lib/supabase';
import { AIConversationMessage } from '../types';

export class ConversationArchiveRepository {
    async archiveMessages(messages: AIConversationMessage[]): Promise<void> {
        if (messages.length === 0) return;

        const archiveData = messages.map(m => ({
            id: m.id,
            tenant_id: m.tenant_id,
            conversation_id: m.conversation_id,
            user_id: m.user_id,
            message_role: m.message_role,
            message_content: m.message_content,
            metadata: m.metadata || {},
            created_at: m.created_at
        }));

        const { error } = await supabaseAdmin
            .from('ai_conversations_archive')
            .insert(archiveData);

        if (error) {
            throw new Error(`Failed to insert into archive: ${error.message}`);
        }
    }

    async deleteExpiredArchivedMessages(retentionDays: number): Promise<number> {
        const threshold = new Date();
        threshold.setDate(threshold.getDate() - retentionDays);

        const { data, error, count } = await supabaseAdmin
            .from('ai_conversations_archive')
            .delete({ count: 'exact' })
            .lt('created_at', threshold.toISOString());

        if (error) {
            throw new Error(`Failed to delete expired archived messages: ${error.message}`);
        }

        return count || 0;
    }
}
