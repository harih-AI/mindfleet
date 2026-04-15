import { ConversationRepository } from '../repositories/conversation_repository';
import { ConversationArchiveRepository } from '../repositories/conversation_archive_repository';

export class ConversationCleanupService {
    private readonly ARCHIVE_DAYS = 90;
    private readonly DELETE_DAYS = 180;

    constructor(
        private conversationRepo: ConversationRepository,
        private archiveRepo: ConversationArchiveRepository
    ) {}

    async executeCleanup(archiveDaysOverride?: number, deleteDaysOverride?: number): Promise<{ archived: number; deleted: number }> {
        const archiveDays = archiveDaysOverride !== undefined ? archiveDaysOverride : this.ARCHIVE_DAYS;
        const deleteDays = deleteDaysOverride !== undefined ? deleteDaysOverride : this.DELETE_DAYS;
        
        console.log(`[Cleanup Service] Starting conversation cleanup job (Archive: ${archiveDays}d, Delete: ${deleteDays}d)...`);

        // 1. Archival Phase
        const oldMessages = await this.conversationRepo.getOldMessages(archiveDays);
        
        if (oldMessages.length > 0) {
            console.log(`[Cleanup Service] Found ${oldMessages.length} messages to archive.`);
            await this.archiveRepo.archiveMessages(oldMessages);
            await this.conversationRepo.deleteMessagesByIds(oldMessages.map(m => m.id));
            console.log(`[Cleanup Service] Successfully archived ${oldMessages.length} messages.`);
        } else {
            console.log('[Cleanup Service] No messages found for archival.');
        }

        // 2. Deletion Phase
        const deletedCount = await this.archiveRepo.deleteExpiredArchivedMessages(deleteDays);
        console.log(`[Cleanup Service] Permanently deleted ${deletedCount} expired archived messages.`);

        return {
            archived: oldMessages.length,
            deleted: deletedCount
        };
    }
}
