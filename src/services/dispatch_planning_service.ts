import { ShopEligibilityService } from './shop_eligibility_service';
import { DemandCalculationService } from './demand_calculation_service';
import { GeoClusterService } from './geo_cluster_service';
import { StaffAssignmentService } from './staff_assignment_service';
import { RouteGenerationService, AssignmentWithRoutes } from './route_generation_service';
import { DispatchDraftService, DraftData } from './dispatch_draft_service';
import { DispatchConfidenceService } from './dispatch_confidence_service';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository';

export interface PlanningResult {
    dispatch_run_id: string;
    status: string;
    shops_planned: number;
    staff_assigned: number;
    confidence_score?: number;
}

export class DispatchPlanningService {
    constructor(
        private readonly eligibilityService: ShopEligibilityService,
        private readonly demandService: DemandCalculationService,
        private readonly clusterService: GeoClusterService,
        private readonly staffAssignmentService: StaffAssignmentService,
        private readonly routeService: RouteGenerationService,
        private readonly draftService: DispatchDraftService,
        private readonly confidenceService: DispatchConfidenceService,
        private readonly runRepo: DispatchRunRepository
    ) {}

    /**
     * Orchestrates the full dispatch planning pipeline.
     */
    async planDispatch(tenantId: string, dispatchRunId: string, userId: string): Promise<PlanningResult> {
        // 0. Validate dispatch run
        const run = await this.runRepo.findById(tenantId, dispatchRunId);
        if (!run) {
            throw new Error(`Dispatch run not found: ${dispatchRunId}`);
        }

        const dispatchDate = run.dispatch_date;

        // STEP 1: Shop Eligibility Filtering
        const eligibleShops = await this.eligibilityService.getEligibleShops(tenantId, dispatchDate);
        if (eligibleShops.length === 0) {
            throw new Error('No eligible shops found for the selected dispatch date');
        }

        const eligibleShopIds = eligibleShops.map(s => s.id);

        // STEP 2: Demand Calculation
        // Result is persisted in dispatch_line_items via DemandCalculationService
        await this.demandService.calculateAndPersistDemand(tenantId, dispatchRunId, eligibleShopIds);

        // STEP 3: Geo Clustering
        const clusters = await this.clusterService.clusterShops(tenantId, dispatchRunId, eligibleShopIds);

        // STEP 4: Staff Assignment
        // Note: StaffAssignmentService.assignClusters takes cluster objects.
        const RawAssignments = await this.staffAssignmentService.assignClusters(tenantId, dispatchRunId, clusters);

        // STEP 5: Route Generation
        const routes: AssignmentWithRoutes[] = await this.routeService.generateRoutes(RawAssignments);

        // STEP 6: Persist Dispatch Draft
        const draftData: DraftData = {
            dispatchDate,
            objective_config: run.objective_config,
            assignments: routes.map(r => ({
                staff_id: r.staff_id,
                distance_est_km: r.distance_est_km,
                stops: r.stops.map(s => ({
                    shop_id: s.shop_id,
                    stop_order: s.stop_order
                }))
            }))
        };

        await this.draftService.saveDraft(tenantId, userId, draftData);

        // STEP 7: Confidence Scoring (Optional)
        let confidenceScore: number | undefined;
        try {
            const confidenceResult = await this.confidenceService.computeConfidence(tenantId, dispatchRunId);
            confidenceScore = confidenceResult.confidence_score;
        } catch (error) {
            console.warn('Failed to compute confidence score, skipping...', error);
        }

        return {
            dispatch_run_id: dispatchRunId,
            status: 'draft',
            shops_planned: eligibleShopIds.length,
            staff_assigned: routes.length,
            confidence_score: confidenceScore
        };
    }
}
