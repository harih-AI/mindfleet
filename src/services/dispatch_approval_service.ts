import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { EventJournalService } from './EventJournalService';
import { DispatchRun } from '../types';
import { EventCategory, EntityType } from '../constants/events';

export class DispatchApprovalService {
    constructor(
        private readonly dispatchRunRepo: DispatchRunRepository,
        private readonly eventJournal: EventJournalService
    ) {}

    /**
     * Approves a dispatch run and logs the action to the authoritative event journal.
     */
    async approveDispatch(tenantId: string, userId: string, role: string, runId: string): Promise<DispatchRun> {
        // Validation logic
        const run = await this.dispatchRunRepo.findById(tenantId, runId);
        if (!run) throw new Error('Dispatch run not found');

        if (run.status === 'APPROVED' || (run.status as string).toUpperCase() === 'APPROVED') {
            throw new Error('Dispatch run is already approved');
        }

        const updatedRun = await this.dispatchRunRepo.approve(tenantId, runId, userId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'DispatchApproved',
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: runId,
            metadata: {
                dispatch_date: updatedRun.dispatch_date,
                approved_at: updatedRun.approved_at
            }
        });

        return updatedRun;
    }
}
