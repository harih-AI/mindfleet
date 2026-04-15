import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository';
import { DispatchStopRepository } from '../repositories/dispatch_stop_repository';
import { EventJournalService } from './EventJournalService';
import { DispatchRun } from '../types';
import { EventCategory, EntityType } from '../constants/events';

export class DispatchExecutionService {
    constructor(
        private readonly dispatchRunRepo: DispatchRunRepository,
        private readonly assignmentRepo: DispatchAssignmentRepository,
        private readonly stopRepo: DispatchStopRepository,
        private readonly eventJournal: EventJournalService
    ) {}

    async executeDispatch(tenantId: string, userId: string, runId: string): Promise<DispatchRun> {
        // Fetch Fetch Dispatch Run
        const run = await this.dispatchRunRepo.findById(tenantId, runId);
        if (!run) throw new Error('Dispatch run not found');

        // State Validation
        const status = (run.status as string).toUpperCase();
        if (status === 'EXECUTING') throw new Error('Dispatch run is already executing');

        if (status !== 'APPROVED') {
            throw new Error(`Execution failed: Dispatch run must be APPROVED. Current status: ${run.status}`);
        }

        const updatedRun = await this.dispatchRunRepo.startExecution(tenantId, runId);
        await this.assignmentRepo.activateByRunId(tenantId, runId);
        await this.stopRepo.activateByRunId(tenantId, runId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'DispatchExecutionStarted',
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: runId,
            metadata: {
                dispatch_date: run.dispatch_date,
                execution_started_at: updatedRun.execution_started_at
            }
        });

        return updatedRun;
    }

    async completeDispatch(tenantId: string, userId: string, runId: string): Promise<DispatchRun> {
        const run = await this.dispatchRunRepo.findById(tenantId, runId);
        if (!run) throw new Error('Dispatch run not found');

        if (run.status.toUpperCase() !== 'EXECUTING') {
             throw new Error(`Completion failed: Dispatch run must be EXECUTING. Current status: ${run.status}`);
        }

        const updatedRun = await this.dispatchRunRepo.complete(tenantId, runId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'DispatchExecutionCompleted',
            event_category: EventCategory.Dispatch,
            entity_type: EntityType.DispatchRun,
            entity_id: runId,
            metadata: {
                completed_at: updatedRun.completed_at
            }
        });

        return updatedRun;
    }
}
