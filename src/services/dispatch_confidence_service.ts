import { ConfidenceDispatchRunRepository } from '../repositories/ConfidenceDispatchRunRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository';

export interface ConfidenceComponents {
    route_density_score: number;
    inventory_sufficiency_score: number;
    staff_capacity_score: number;
    [key: string]: number;
}

export interface ConfidenceResult {
    dispatch_run_id: string;
    confidence_score: number;
    components: ConfidenceComponents;
}

export class DispatchConfidenceService {
    constructor(
        private runRepo: ConfidenceDispatchRunRepository,
        private lineItemRepo: DispatchLineItemRepository,
        private assignmentRepo: DispatchAssignmentRepository
    ) {}

    async computeConfidence(tenantId: string, dispatchRunId: string): Promise<ConfidenceResult> {
        // 1. Validate dispatch run exists
        const run = await this.runRepo.findById(tenantId, dispatchRunId);
        if (!run) {
            throw new Error(`Dispatch run not found: ${dispatchRunId}`);
        }

        // 2. Fetch line items (demand data)
        const lineItems = await this.lineItemRepo.findByRunId(tenantId, dispatchRunId);

        // 3. Fetch assignments (staff / cluster data)
        const assignments = await this.assignmentRepo.findByRunId(tenantId, dispatchRunId);

        // 4. Compute component scores
        const routeDensityScore = this.computeRouteDensityScore(lineItems, assignments);
        const inventorySufficiencyScore = this.computeInventorySufficiencyScore(lineItems);
        const staffCapacityScore = this.computeStaffCapacityScore(assignments, lineItems);

        const components: ConfidenceComponents = {
            route_density_score: routeDensityScore,
            inventory_sufficiency_score: inventorySufficiencyScore,
            staff_capacity_score: staffCapacityScore
        };

        // 5. Weighted final score: 40% density + 30% inventory + 30% staff
        const rawScore =
            0.4 * routeDensityScore +
            0.3 * inventorySufficiencyScore +
            0.3 * staffCapacityScore;

        const finalScore = Math.min(100, Math.max(0, Math.round(rawScore)));

        // 6. Persist score back to dispatch_runs
        await this.runRepo.saveConfidenceScore(tenantId, dispatchRunId, finalScore, components);

        return {
            dispatch_run_id: dispatchRunId,
            confidence_score: finalScore,
            components
        };
    }

    /**
     * Route Density Score: Measures clustering efficiency.
     * More shops per cluster = denser = higher score.
     * Weighted:
     *   - If avg shops/cluster >= 10 → 100
     *   - If avg shops/cluster >= 5  → 75
     *   - If avg shops/cluster >= 2  → 50
     *   - Otherwise                  → 25
     */
    computeRouteDensityScore(lineItems: any[], assignments: any[]): number {
        if (lineItems.length === 0) return 0;

        const uniqueShops = new Set(lineItems.map(li => li.shop_id)).size;
        const uniqueClusters = new Set(assignments.map(a => a.cluster_id).filter(Boolean)).size;

        if (uniqueClusters === 0) {
            // No cluster assignments yet — partial plan
            return Math.min(50, uniqueShops * 5);
        }

        const avgShopsPerCluster = uniqueShops / uniqueClusters;

        if (avgShopsPerCluster >= 10) return 100;
        if (avgShopsPerCluster >= 5) return 75;
        if (avgShopsPerCluster >= 2) return 50;
        return 25;
    }

    /**
     * Inventory Sufficiency Score: Validates demand is non-zero and complete.
     * All line items must have quantity > 0.
     * Proportion of fulfilled items drives the score.
     */
    computeInventorySufficiencyScore(lineItems: any[]): number {
        if (lineItems.length === 0) return 0;

        const fulfilled = lineItems.filter(li => li.quantity > 0).length;
        const ratio = fulfilled / lineItems.length;
        return Math.round(ratio * 100);
    }

    /**
     * Staff Capacity Score: Validates that assignments don't overload staff.
     * Compares shops per assignment to max_stops.
     * Lower utilization ratio → higher score.
     */
    computeStaffCapacityScore(assignments: any[], lineItems: any[]): number {
        if (assignments.length === 0) return 0;

        const uniqueShops = new Set(lineItems.map(li => li.shop_id)).size;
        if (uniqueShops === 0) return 100;

        let totalCapacity = 0;
        for (const a of assignments) {
            const maxStops = a.staff_profiles?.max_stops ?? a.max_stops ?? 20;
            totalCapacity += maxStops;
        }

        if (totalCapacity === 0) return 0;

        const utilizationRatio = uniqueShops / totalCapacity;

        // Below 80% utilization = 100 score; at 100% = 60; above = drops proportionally
        if (utilizationRatio <= 0.8) return 100;
        if (utilizationRatio <= 1.0) return Math.round((1 - (utilizationRatio - 0.8) * 2) * 100);
        return Math.max(0, Math.round((1 - utilizationRatio) * 100));
    }
}
