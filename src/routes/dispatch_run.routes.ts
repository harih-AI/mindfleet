import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { DispatchRunController } from '../controllers/dispatch_run_controller.js';
import { DispatchRunService } from '../services/dispatch_run_service.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { requireRole } from '../middleware/authGuard.js';

export const dispatchRunRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const dispatchRunRepo = new DispatchRunRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const dispatchRunService = new DispatchRunService(dispatchRunRepo, eventJournalService);
    const dispatchRunController = new DispatchRunController(dispatchRunService);

    // Apply Admin/Manager role guard
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));

    fastify.post('/dispatch_runs', dispatchRunController.createDispatchRun.bind(dispatchRunController));
    fastify.get('/dispatch_runs', dispatchRunController.listDispatchRuns.bind(dispatchRunController));
    
    // Alises for hyphenated paths
    fastify.post('/dispatch-runs', dispatchRunController.createDispatchRun.bind(dispatchRunController));
    fastify.get('/dispatch-runs', dispatchRunController.listDispatchRuns.bind(dispatchRunController));

    // Workflow actions
    const approve = dispatchRunController.approve.bind(dispatchRunController);
    const cancel = dispatchRunController.cancel.bind(dispatchRunController);
    const start = dispatchRunController.start.bind(dispatchRunController);
    const complete = dispatchRunController.complete.bind(dispatchRunController);

    fastify.patch('/dispatch_runs/:id/approve', approve);
    fastify.patch('/dispatch-runs/:id/approve', approve);
    
    fastify.patch('/dispatch_runs/:id/cancel', cancel);
    fastify.patch('/dispatch-runs/:id/cancel', cancel);
    
    fastify.patch('/dispatch_runs/:id/start', start);
    fastify.patch('/dispatch-runs/:id/start', start);
    
    fastify.patch('/dispatch_runs/:id/complete', complete);
    fastify.patch('/dispatch-runs/:id/complete', complete);
};
