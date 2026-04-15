import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { DispatchAssignmentRepository } from '../repositories/dispatch_assignment_repository';
import { DispatchStopRepository } from '../repositories/dispatch_stop_repository';
import { DispatchRun, DispatchAssignment, DispatchStop } from '../types';

export interface DraftData {
    dispatchDate: string;
    objective_config?: any;
    assignments: {
        staff_id: string;
        distance_est_km?: number;
        sla_risk_score?: number;
        stops: {
            shop_id: string;
            stop_order: number;
        }[];
    }[];
}

export class DispatchDraftService {
    constructor(
        private readonly dispatchRunRepo: DispatchRunRepository,
        private readonly dispatchAssignmentRepo: DispatchAssignmentRepository,
        private readonly dispatchStopRepo: DispatchStopRepository
    ) {}

    /**
     * Persists a dispatch draft including run metadata, assignments, and stops.
     * Aligns with Production Spec: Runs -> Assignments (hierarchical) -> Stops.
     */
    async saveDraft(tenantId: string, userId: string, data: DraftData): Promise<DispatchRun> {
        // 1. Insert or reuse dispatch run
        let run = await this.dispatchRunRepo.findByDate(tenantId, data.dispatchDate);
        if (!run) {
            run = await this.dispatchRunRepo.create(tenantId, data.dispatchDate, userId, data.objective_config);
        }

        const runId = run.id;
        const version = run.dispatch_version;

        try {
            // 2. Clear old data for this run instance (simplification for draft phase)
            // In a production versioning system, we might increment version, 
            // but for "save draft" we typically clear/replace the current version's mutable state.
            await this.dispatchStopRepo.deleteByRunId(tenantId, runId);
            await this.dispatchAssignmentRepo.deleteByRunId(tenantId, runId);

            // 3. Persist Assignments and their Stops
            if (data.assignments.length > 0) {
                for (const assignmentData of data.assignments) {
                    // Create Assignment
                    const assignments = await this.dispatchAssignmentRepo.createMany([{
                        tenant_id: tenantId,
                        dispatch_run_id: runId,
                        dispatch_version: version,
                        staff_id: assignmentData.staff_id,
                        stops_count: assignmentData.stops.length,
                        distance_est_km: assignmentData.distance_est_km,
                        sla_risk_score: assignmentData.sla_risk_score,
                        status: 'PENDING'
                    }]);

                    const assignmentId = assignments[0].id;

                    // Create Stops for this assignment
                    if (assignmentData.stops.length > 0) {
                        await this.dispatchStopRepo.createMany(
                            assignmentData.stops.map(s => ({
                                tenant_id: tenantId,
                                dispatch_run_id: runId,
                                assignment_id: assignmentId,
                                dispatch_version: version,
                                shop_id: s.shop_id,
                                stop_order: s.stop_order,
                                execution_state: 'PENDING'
                            }))
                        );
                    }
                }
            }

            return run;
        } catch (error: any) {
            throw new Error(`Failed to persist dispatch draft: ${error.message}`);
        }
    }
}
