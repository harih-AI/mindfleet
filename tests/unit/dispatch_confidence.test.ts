import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchConfidenceService } from '../../src/services/dispatch_confidence_service';

describe('DispatchConfidenceService', () => {
    let service: DispatchConfidenceService;

    const mockRunRepo = { findById: vi.fn(), saveConfidenceScore: vi.fn() };
    const mockLineItemRepo = { findByRunId: vi.fn() };
    const mockAssignmentRepo = { findByRunId: vi.fn() };

    const tenantId = 't-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchConfidenceService(
            mockRunRepo as any,
            mockLineItemRepo as any,
            mockAssignmentRepo as any
        );
    });

    // ─── Route Density Score ──────────────────────────────────────────
    describe('computeRouteDensityScore', () => {
        it('should return 100 for avg ≥ 10 shops/cluster', () => {
            const lineItems = Array.from({ length: 20 }, (_, i) => ({ shop_id: `s-${i}` }));
            const assignments = Array.from({ length: 2 }, (_, i) => ({ cluster_id: `c-${i}` }));
            const score = service.computeRouteDensityScore(lineItems, assignments);
            expect(score).toBe(100);
        });

        it('should return 75 for avg 5-9 shops/cluster', () => {
            const lineItems = Array.from({ length: 10 }, (_, i) => ({ shop_id: `s-${i}` }));
            const assignments = Array.from({ length: 2 }, (_, i) => ({ cluster_id: `c-${i}` }));
            const score = service.computeRouteDensityScore(lineItems, assignments);
            expect(score).toBe(75);
        });

        it('should return 50 for avg 2-4 shops/cluster', () => {
            const lineItems = Array.from({ length: 4 }, (_, i) => ({ shop_id: `s-${i}` }));
            const assignments = Array.from({ length: 2 }, (_, i) => ({ cluster_id: `c-${i}` }));
            const score = service.computeRouteDensityScore(lineItems, assignments);
            expect(score).toBe(50);
        });

        it('should return 0 for empty line items', () => {
            const score = service.computeRouteDensityScore([], []);
            expect(score).toBe(0);
        });
    });

    // ─── Inventory Sufficiency Score ──────────────────────────────────
    describe('computeInventorySufficiencyScore', () => {
        it('should return 100 if all items fulfilled', () => {
            const items = [{ quantity: 5 }, { quantity: 10 }];
            expect(service.computeInventorySufficiencyScore(items)).toBe(100);
        });

        it('should return 50 if half of items have zero quantity', () => {
            const items = [{ quantity: 0 }, { quantity: 5 }];
            expect(service.computeInventorySufficiencyScore(items)).toBe(50);
        });

        it('should return 0 for empty line items', () => {
            expect(service.computeInventorySufficiencyScore([])).toBe(0);
        });
    });

    // ─── Staff Capacity Score ─────────────────────────────────────────
    describe('computeStaffCapacityScore', () => {
        it('should return 100 for utilization ≤ 80%', () => {
            const assignments = [{ staff_profiles: { max_stops: 20 } }];
            const lineItems = Array.from({ length: 10 }, (_, i) => ({ shop_id: `s-${i}` }));
            const score = service.computeStaffCapacityScore(assignments, lineItems);
            expect(score).toBe(100);
        });

        it('should return lower score for high utilization', () => {
            const assignments = [{ staff_profiles: { max_stops: 10 } }];
            const lineItems = Array.from({ length: 10 }, (_, i) => ({ shop_id: `s-${i}` }));
            const score = service.computeStaffCapacityScore(assignments, lineItems);
            // 10/10 = 100% utilization → score 60
            expect(score).toBe(60);
        });

        it('should return 0 for empty assignments', () => {
            expect(service.computeStaffCapacityScore([], [{ shop_id: 's-1' }])).toBe(0);
        });
    });

    // ─── Final Score Aggregation ──────────────────────────────────────
    describe('computeConfidence (full flow)', () => {
        it('should calculate and persist a weighted final score', async () => {
            mockRunRepo.findById.mockResolvedValue({ id: runId });
            mockLineItemRepo.findByRunId.mockResolvedValue(
                Array.from({ length: 10 }, (_, i) => ({ shop_id: `s-${i}`, quantity: 5 }))
            );
            mockAssignmentRepo.findByRunId.mockResolvedValue([
                { cluster_id: 'c-1', staff_profiles: { max_stops: 20 } },
                { cluster_id: 'c-2', staff_profiles: { max_stops: 20 } }
            ]);
            mockRunRepo.saveConfidenceScore.mockResolvedValue(undefined);

            const result = await service.computeConfidence(tenantId, runId);

            expect(result.dispatch_run_id).toBe(runId);
            expect(result.confidence_score).toBeGreaterThan(0);
            expect(result.confidence_score).toBeLessThanOrEqual(100);
            expect(result.components.route_density_score).toBeDefined();
            expect(result.components.inventory_sufficiency_score).toBe(100);
            expect(mockRunRepo.saveConfidenceScore).toHaveBeenCalledOnce();
        });

        it('should throw if dispatch run not found', async () => {
            mockRunRepo.findById.mockResolvedValue(null);
            await expect(service.computeConfidence(tenantId, runId))
                .rejects.toThrow('Dispatch run not found');
        });
    });
});
