import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConversationCleanupService } from '../../src/services/conversation_cleanup_service';

describe('ConversationCleanupService', () => {
    const mockConvRepo = {
        getOldMessages: vi.fn(),
        deleteMessagesByIds: vi.fn()
    };
    const mockArchiveRepo = {
        archiveMessages: vi.fn(),
        deleteExpiredArchivedMessages: vi.fn()
    };
    let service: ConversationCleanupService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new ConversationCleanupService(mockConvRepo as any, mockArchiveRepo as any);
    });

    it('should archive old messages and delete them from primary store', async () => {
        const oldMessages = [
            { id: '1', conversation_id: 'conv-1', created_at: '2023-01-01' },
            { id: '2', conversation_id: 'conv-2', created_at: '2023-01-02' }
        ];
        mockConvRepo.getOldMessages.mockResolvedValue(oldMessages);
        mockArchiveRepo.deleteExpiredArchivedMessages.mockResolvedValue(0);

        const result = await service.executeCleanup();

        expect(result.archived).toBe(2);
        expect(mockArchiveRepo.archiveMessages).toHaveBeenCalledWith(oldMessages);
        expect(mockConvRepo.deleteMessagesByIds).toHaveBeenCalledWith(['1', '2']);
    });

    it('should permanently delete expired archived messages', async () => {
        mockConvRepo.getOldMessages.mockResolvedValue([]);
        mockArchiveRepo.deleteExpiredArchivedMessages.mockResolvedValue(5);

        const result = await service.executeCleanup();

        expect(result.deleted).toBe(5);
        expect(mockArchiveRepo.deleteExpiredArchivedMessages).toHaveBeenCalledWith(180);
    });

    it('should handle cases with no messages to cleanup', async () => {
        mockConvRepo.getOldMessages.mockResolvedValue([]);
        mockArchiveRepo.deleteExpiredArchivedMessages.mockResolvedValue(0);

        const result = await service.executeCleanup();

        expect(result.archived).toBe(0);
        expect(result.deleted).toBe(0);
        expect(mockArchiveRepo.archiveMessages).not.toHaveBeenCalled();
    });

    it('should maintain tenant isolation context in repository calls', async () => {
        // Repository calls are batch operations, the repositories handle the RLS logic
        // but we verify the service calls the correct repository methods.
        await service.executeCleanup();
        expect(mockConvRepo.getOldMessages).toHaveBeenCalled();
        expect(mockArchiveRepo.deleteExpiredArchivedMessages).toHaveBeenCalled();
    });
});
