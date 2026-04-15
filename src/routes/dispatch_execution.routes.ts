import { FastifyInstance } from 'fastify';
import { DispatchExecutionController } from '../controllers/dispatch_execution_controller.js';
import { DispatchExecutionService } from '../services/dispatch_execution_service.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository.js';
import { DispatchStopRepository } from '../repositories/dispatch_stop_repository.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { requireRole } from '../middleware/authGuard.js';

export async function dispatchExecutionRoutes(fastify: FastifyInstance) {
    const runRepo = new DispatchRunRepository();
    const assignmentRepo = new DispatchAssignmentRepository();
    const stopRepo = new DispatchStopRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);

    const executionService = new DispatchExecutionService(
        runRepo,
        assignmentRepo,
        stopRepo,
        eventJournalService
    );
    const executionController = new DispatchExecutionController(executionService);

    /**
     * POST /dispatch_runs/:dispatch_run_id/start
     * Transitions a dispatch run to EXECUTING state.
     */
    fastify.post(
        '/dispatch_runs/:dispatch_run_id/start',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        executionController.execute.bind(executionController)
    );
    fastify.post(
        '/dispatch-runs/:id/start',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        executionController.execute.bind(executionController)
    );

    /**
     * POST /dispatch_runs/:dispatch_run_id/complete
     * Transitions a dispatch run to COMPLETED state.
     */
    fastify.post(
        '/dispatch_runs/:dispatch_run_id/complete',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        executionController.complete.bind(executionController)
    );
    fastify.post(
        '/dispatch-runs/:id/complete',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        executionController.complete.bind(executionController)
    );
}
