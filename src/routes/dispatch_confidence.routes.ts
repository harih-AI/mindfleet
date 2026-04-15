import { FastifyInstance } from 'fastify';
import { DispatchConfidenceController } from '../controllers/dispatch_confidence_controller.js';
import { DispatchConfidenceService } from '../services/dispatch_confidence_service.js';
import { ConfidenceDispatchRunRepository } from '../repositories/ConfidenceDispatchRunRepository.js';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository.js';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository.js';

export async function dispatchConfidenceRoutes(fastify: FastifyInstance) {
    const runRepo = new ConfidenceDispatchRunRepository();
    const lineItemRepo = new DispatchLineItemRepository();
    const assignmentRepo = new DispatchAssignmentRepository();

    const confidenceService = new DispatchConfidenceService(runRepo, lineItemRepo, assignmentRepo);
    const confidenceController = new DispatchConfidenceController(confidenceService);

    fastify.post('/dispatch_runs/confidence_score', confidenceController.computeScore.bind(confidenceController));
    fastify.post('/dispatch-runs/confidence-score', confidenceController.computeScore.bind(confidenceController));
}
