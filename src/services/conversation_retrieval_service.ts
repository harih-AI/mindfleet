import { ConversationRepository } from '../repositories/conversation_repository';

export interface AIThreadMessage {
    role: string;
    content: string;
}

export class ConversationRetrievalService {
    constructor(private conversationRepo: ConversationRepository) {}

    /**
     * Retrieves messages for a conversation formatted for AI model consumption.
     */
    async getAIThread(conversationId: string, tenantId: string): Promise<AIThreadMessage[]> {
        if (!conversationId) {
            throw new Error('missing_conversation_id');
        }

        const messages = await this.conversationRepo.getHistory(conversationId, tenantId);
        
        if (messages.length === 0) {
            throw new Error('conversation_not_found');
        }

        // Return messages in chronological order (repository already sorts by created_at)
        return messages.map(msg => ({
            role: msg.message_role,
            content: msg.message_content
        }));
    }
}
