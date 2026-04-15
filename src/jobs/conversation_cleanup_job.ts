import { ConversationCleanupService } from '../services/conversation_cleanup_service';
import { ConversationRepository } from '../repositories/conversation_repository';
import { ConversationArchiveRepository } from '../repositories/conversation_archive_repository';

export class ConversationCleanupJob {
    private cleanupService: ConversationCleanupService;

    constructor() {
        const conversationRepo = new ConversationRepository();
        const archiveRepo = new ConversationArchiveRepository();
        this.cleanupService = new ConversationCleanupService(conversationRepo, archiveRepo);
    }

    async run() {
        try {
            const result = await this.cleanupService.executeCleanup();
            console.log(`[Cleanup Job] Completed successfully. Archived: ${result.archived}, Deleted: ${result.deleted}`);
        } catch (error) {
            console.error('[Cleanup Job] Failed to execute cleanup:', error);
            // In a real system, we would log this to an external monitoring tool
        }
    }
}

// Export a singleton instance if needed for a cron manager
export const conversationCleanupJob = new ConversationCleanupJob();
