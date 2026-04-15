import { FastifyInstance } from 'fastify';
import { DispatchPlanningController } from '../controllers/dispatch_planning_controller.js';
import { DispatchPlanningService } from '../services/dispatch_planning_service.js';
import { ShopEligibilityService } from '../services/shop_eligibility_service.js';
import { DemandCalculationService } from '../services/demand_calculation_service.js';
import { GeoClusterService } from '../services/geo_cluster_service.js';
import { StaffAssignmentService } from '../services/staff_assignment_service.js';
import { RouteGenerationService } from '../services/route_generation_service.js';
import { DispatchDraftService } from '../services/dispatch_draft_service.js';
import { DispatchConfidenceService } from '../services/dispatch_confidence_service.js';
import { ShopRepository } from '../repositories/ShopRepository.js';
import { ShopCadenceRepository } from '../repositories/ShopCadenceRepository.js';
import { CreditLimitRepository } from '../repositories/CreditLimitRepository.js';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository.js';
import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository.js';
import { StaffRepository } from '../repositories/StaffRepository.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository.js';
import { DispatchStopRepository } from '../repositories/dispatch_stop_repository.js';
import { ConfidenceDispatchRunRepository } from '../repositories/ConfidenceDispatchRunRepository.js';

export async function dispatchPlanningRoutes(fastify: FastifyInstance) {
    // Repositories
    const shopRepo = new ShopRepository();
    const cadenceRepo = new ShopCadenceRepository();
    const creditRepo = new CreditLimitRepository();
    const lineItemRepo = new DispatchLineItemRepository();
    const skuRepo = new SkuCatalogRepository();
    const staffRepo = new StaffRepository();
    const runRepo = new DispatchRunRepository();
    const assignmentRepo = new DispatchAssignmentRepository();
    const stopRepo = new DispatchStopRepository();
    const confidenceRunRepo = new ConfidenceDispatchRunRepository();

    // Services
    const eligibilityService = new ShopEligibilityService(shopRepo, cadenceRepo, creditRepo);
    const demandService = new DemandCalculationService(skuRepo, lineItemRepo, cadenceRepo);
    const clusterService = new GeoClusterService(shopRepo);
    const staffAssignmentService = new StaffAssignmentService(staffRepo);
    const routeService = new RouteGenerationService();
    const draftService = new DispatchDraftService(runRepo, assignmentRepo, stopRepo);
    const confidenceService = new DispatchConfidenceService(confidenceRunRepo, lineItemRepo, assignmentRepo);

    const planningService = new DispatchPlanningService(
        eligibilityService,
        demandService,
        clusterService,
        staffAssignmentService,
        routeService,
        draftService,
        confidenceService,
        runRepo
    );

    const controller = new DispatchPlanningController(planningService);

    // Canonical snake_case path — matches DB column naming conventions
    fastify.post('/dispatch_runs/:dispatch_run_id/plan', controller.plan.bind(controller));
}
