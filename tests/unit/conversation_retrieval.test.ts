import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConversationRetrievalService } from '../../src/services/conversation_retrieval_service';

describe('ConversationRetrievalService', () => {
    const mockRepo = {
        getHistory: vi.fn()
    };
    let service: ConversationRetrievalService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new ConversationRetrievalService(mockRepo as any);
    });

    it('should retrieve and format conversation history for AI', async () => {
        const mockMessages = [
            { message_role: 'system', message_content: 'You are helpful' },
            { message_role: 'user', message_content: 'Summarize dispatch' },
            { message_role: 'assistant', message_content: 'Summary: ...' }
        ];
        mockRepo.getHistory.mockResolvedValue(mockMessages);

        const result = await service.getAIThread('conv-123', 'tenant-1');
        
        expect(result).toEqual([
            { role: 'system', content: 'You are helpful' },
            { role: 'user', content: 'Summarize dispatch' },
            { role: 'assistant', content: 'Summary: ...' }
        ]);
        expect(mockRepo.getHistory).toHaveBeenCalledWith('conv-123', 'tenant-1');
    });

    it('should throw error if no messages found', async () => {
        mockRepo.getHistory.mockResolvedValue([]);
        await expect(service.getAIThread('empty', 't-1')).rejects.toThrow('conversation_not_found');
    });

    it('should throw error if conversation_id is missing', async () => {
        await expect(service.getAIThread('', 't-1')).rejects.toThrow('missing_conversation_id');
    });
});
