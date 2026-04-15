import { FastifyInstance } from 'fastify';
import { DispatchDraftController } from '../controllers/dispatch_draft_controller.js';
import { DispatchDraftService } from '../services/dispatch_draft_service.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository.js';
import { DispatchStopRepository } from '../repositories/dispatch_stop_repository.js';

export async function dispatchDraftRoutes(app: FastifyInstance) {
    const dispatchRunRepo = new DispatchRunRepository();
    const dispatchAssignmentRepo = new DispatchAssignmentRepository();
    const dispatchStopRepo = new DispatchStopRepository();
    const service = new DispatchDraftService(
        dispatchRunRepo,
        dispatchAssignmentRepo,
        dispatchStopRepo
    );
    const controller = new DispatchDraftController(service);

    app.post('/dispatch_runs/draft', controller.saveDraft.bind(controller));
    app.post('/dispatch-runs/draft', controller.saveDraft.bind(controller));
}
