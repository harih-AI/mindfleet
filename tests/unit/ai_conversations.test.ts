import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConversationHistoryService } from '../../src/services/conversation_history_service';

describe('ConversationHistoryService', () => {
    const mockRepo = {
        storeMessage: vi.fn(),
        getHistory: vi.fn()
    };
    let service: ConversationHistoryService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new ConversationHistoryService(mockRepo as any);
    });

    it('should successfully add a message with valid role', async () => {
        const mockMsg = { conversation_id: 'conv-1', role: 'user', content: 'hello' };
        mockRepo.storeMessage.mockResolvedValue({ id: '1', ...mockMsg });

        const result = await service.addMessage({
            tenant_id: 't-1',
            user_id: 'u-1',
            conversation_id: 'conv-1',
            role: 'user',
            content: 'hello'
        });

        expect(result.conversation_id).toBe('conv-1');
        expect(mockRepo.storeMessage).toHaveBeenCalled();
    });

    it('should throw error for invalid role', async () => {
        await expect(service.addMessage({
            tenant_id: 't-1',
            user_id: 'u-1',
            conversation_id: 'conv-1',
            role: 'hacker' as any,
            content: 'hi'
        })).rejects.toThrow('Invalid message role');
    });

    it('should retrieve conversation history in order', async () => {
        const mockHistory = [
            { message_role: 'user', message_content: 'hello' },
            { message_role: 'assistant', message_content: 'hi' }
        ];
        mockRepo.getHistory.mockResolvedValue(mockHistory);

        const result = await service.getConversation('conv-1', 't-1');
        
        expect(result).toHaveLength(2);
        expect(result[0].message_role).toBe('user');
        expect(mockRepo.getHistory).toHaveBeenCalledWith('conv-1', 't-1');
    });

    it('should throw error if conversation_id is missing on retrieval', async () => {
        await expect(service.getConversation('', 't-1')).rejects.toThrow('Missing conversation_id');
    });
});
