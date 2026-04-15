import { ConversationRepository } from '../repositories/conversation_repository';
import { AIConversationMessage, MessageRole } from '../types';

export class ConversationHistoryService {
    constructor(private conversationRepo: ConversationRepository) {}

    /**
     * Stores a new message in a conversation.
     */
    async addMessage(params: {
        tenant_id: string;
        user_id: string;
        conversation_id: string;
        role: MessageRole;
        content: string;
        metadata?: any;
    }): Promise<AIConversationMessage> {
        if (!['user', 'assistant', 'system'].includes(params.role)) {
            throw new Error(`Invalid message role: ${params.role}`);
        }

        return this.conversationRepo.storeMessage({
            tenant_id: params.tenant_id,
            user_id: params.user_id,
            conversation_id: params.conversation_id,
            message_role: params.role,
            message_content: params.content,
            metadata: params.metadata || {}
        });
    }

    /**
     * Retrieves the full history of a conversation.
     */
    async getConversation(conversationId: string, tenantId: string): Promise<AIConversationMessage[]> {
        if (!conversationId) {
            throw new Error('Missing conversation_id');
        }

        return this.conversationRepo.getHistory(conversationId, tenantId);
    }
}
