import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchPlanningService } from '../../src/services/dispatch_planning_service';

describe('DispatchPlanningService', () => {
    let service: DispatchPlanningService;

    const mockEligibilityService = { getEligibleShops: vi.fn() };
    const mockDemandService = { calculateAndPersistDemand: vi.fn() };
    const mockClusterService = { clusterShops: vi.fn() };
    const mockStaffAssignmentService = { assignClusters: vi.fn() };
    const mockRouteService = { generateRoutes: vi.fn() };
    const mockDraftService = { saveDraft: vi.fn() };
    const mockConfidenceService = { computeConfidence: vi.fn() };
    const mockRunRepo = { findById: vi.fn() };

    const tenantId = 't-1';
    const runId = 'r-1';
    const userId = 'u-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchPlanningService(
            mockEligibilityService as any,
            mockDemandService as any,
            mockClusterService as any,
            mockStaffAssignmentService as any,
            mockRouteService as any,
            mockDraftService as any,
            mockConfidenceService as any,
            mockRunRepo as any
        );
    });

    it('should orchestrate the full planning pipeline successfully', async () => {
        // Setup mocks
        mockRunRepo.findById.mockResolvedValue({ id: runId, dispatch_date: '2026-03-15', objective_config: {} });
        mockEligibilityService.getEligibleShops.mockResolvedValue([{ id: 's-1', name: 'Shop 1' }]);
        mockDemandService.calculateAndPersistDemand.mockResolvedValue(undefined);
        mockClusterService.clusterShops.mockResolvedValue([{ cluster_id: 'c-1', shops: [{ id: 's-1' }] }]);
        mockStaffAssignmentService.assignClusters.mockResolvedValue([{ staff_id: 'st-1', cluster_id: 'c-1', shops: ['s-1'] }]);
        mockRouteService.generateRoutes.mockResolvedValue([{
            staff_id: 'st-1',
            cluster_id: 'c-1',
            shops: ['s-1'],
            stops: [{ shop_id: 's-1', stop_order: 1 }],
            distance_est_km: 5
        }]);
        mockDraftService.saveDraft.mockResolvedValue({ id: runId });
        mockConfidenceService.computeConfidence.mockResolvedValue({ confidence_score: 85 });

        const result = await service.planDispatch(tenantId, runId, userId);

        expect(result.dispatch_run_id).toBe(runId);
        expect(result.status).toBe('draft');
        expect(result.shops_planned).toBe(1);
        expect(result.staff_assigned).toBe(1);
        expect(result.confidence_score).toBe(85);

        // Verify calls
        expect(mockEligibilityService.getEligibleShops).toHaveBeenCalledWith(tenantId, '2026-03-15');
        expect(mockDemandService.calculateAndPersistDemand).toHaveBeenCalledWith(tenantId, runId, ['s-1']);
        expect(mockClusterService.clusterShops).toHaveBeenCalledWith(tenantId, runId, ['s-1']);
        expect(mockStaffAssignmentService.assignClusters).toHaveBeenCalled();
        expect(mockRouteService.generateRoutes).toHaveBeenCalled();
        expect(mockDraftService.saveDraft).toHaveBeenCalled();
        expect(mockConfidenceService.computeConfidence).toHaveBeenCalledWith(tenantId, runId);
    });

    it('should throw error if no eligible shops are found', async () => {
        mockRunRepo.findById.mockResolvedValue({ id: runId, dispatch_date: '2026-03-15' });
        mockEligibilityService.getEligibleShops.mockResolvedValue([]);

        await expect(service.planDispatch(tenantId, runId, userId))
            .rejects.toThrow('No eligible shops found for the selected dispatch date');
    });

    it('should throw error if dispatch run not found', async () => {
        mockRunRepo.findById.mockResolvedValue(null);

        await expect(service.planDispatch(tenantId, runId, userId))
            .rejects.toThrow(`Dispatch run not found: ${runId}`);
    });

    it('should continue if confidence scoring fails', async () => {
        mockRunRepo.findById.mockResolvedValue({ id: runId, dispatch_date: '2026-03-15' });
        mockEligibilityService.getEligibleShops.mockResolvedValue([{ id: 's-1' }]);
        mockDemandService.calculateAndPersistDemand.mockResolvedValue(undefined);
        mockClusterService.clusterShops.mockResolvedValue([]);
        mockStaffAssignmentService.assignClusters.mockResolvedValue([]);
        mockRouteService.generateRoutes.mockResolvedValue([]);
        mockDraftService.saveDraft.mockResolvedValue({ id: runId });
        mockConfidenceService.computeConfidence.mockRejectedValue(new Error('Scoring failed'));

        const result = await service.planDispatch(tenantId, runId, userId);
        expect(result.confidence_score).toBeUndefined();
    });
});
