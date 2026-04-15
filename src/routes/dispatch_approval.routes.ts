import { FastifyInstance } from 'fastify';
import { DispatchApprovalController } from '../controllers/dispatch_approval_controller.js';
import { DispatchApprovalService } from '../services/dispatch_approval_service.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { requireRole } from '../middleware/authGuard.js';

export async function dispatchApprovalRoutes(fastify: FastifyInstance) {
    const runRepo = new DispatchRunRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const approvalService = new DispatchApprovalService(runRepo, eventJournalService);
    const approvalController = new DispatchApprovalController(approvalService);

    /**
     * POST /dispatch_runs/:dispatch_run_id/approve
     * Approves a dispatch run for execution.
     */
    fastify.post(
        '/dispatch_runs/:dispatch_run_id/approve',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        approvalController.approve.bind(approvalController)
    );
    fastify.post(
        '/dispatch-runs/:id/approve',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        approvalController.approve.bind(approvalController)
    );
}
