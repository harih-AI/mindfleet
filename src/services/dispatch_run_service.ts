import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { EventJournalService } from './EventJournalService';
import { DispatchRun } from '../types';
import { EventType, EventCategory, EntityType } from '../constants/events';

export class DispatchRunService {
    constructor(
        private readonly dispatchRunRepo: DispatchRunRepository,
        private readonly eventJournal: EventJournalService
    ) {}

    async createDispatchRun(tenantId: string, userId: string, dispatchDate: string): Promise<DispatchRun> {
        const existingRun = await this.dispatchRunRepo.findByDate(tenantId, dispatchDate);
        if (existingRun) {
            throw new Error('A dispatch run already exists for this date.');
        }

        const run = await this.dispatchRunRepo.create(tenantId, dispatchDate, userId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: EventType.DispatchRunCreated,
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: run.id,
            metadata: {
                dispatch_date: run.dispatch_date,
                status: run.status
            }
        });

        return run;
    }

    async approveDispatchRun(tenantId: string, id: string, userId: string): Promise<DispatchRun> {
        const run = await this.dispatchRunRepo.approve(tenantId, id, userId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: EventType.DispatchApproved,
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: id,
            metadata: { status: run.status }
        });

        return run;
    }

    async cancelDispatchRun(tenantId: string, id: string, userId: string): Promise<DispatchRun> {
        const run = await this.dispatchRunRepo.cancel(tenantId, id);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'DispatchCancelled', // Assuming this exists or using generic
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: id,
            metadata: { status: run.status }
        });

        return run;
    }

    async startDispatchExecution(tenantId: string, id: string, userId: string): Promise<DispatchRun> {
        const run = await this.dispatchRunRepo.startExecution(tenantId, id);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: EventType.DispatchExecutionStarted,
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: id,
            metadata: { status: run.status }
        });

        return run;
    }

    async completeDispatchRun(tenantId: string, id: string, userId: string): Promise<DispatchRun> {
        const run = await this.dispatchRunRepo.complete(tenantId, id);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: EventType.DispatchCompleted,
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: id,
            metadata: { status: run.status }
        });

        return run;
    }

    async listDispatchRuns(tenantId: string): Promise<DispatchRun[]> {
        return this.dispatchRunRepo.list(tenantId);
    }
}
