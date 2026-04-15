import { StaffRepository } from '../repositories/StaffRepository';
import { StaffProfile, StaffAssignment } from '../types';

export interface AssignmentResult {
    staff_id: string;
    cluster_id: string;
    shops: string[];
}

export class StaffAssignmentService {
    constructor(private staffRepo: StaffRepository) {}

    async assignClusters(
        tenantId: string,
        dispatchRunId: string,
        clusters: { cluster_id: string; shops: string[] | { id: string }[] }[]
    ): Promise<AssignmentResult[]> {
        // 1. Fetch available delivery staff
        const staff = await this.staffRepo.findActiveDeliveryStaff(tenantId);
        
        if (staff.length === 0) {
            throw new Error('No active delivery staff available for assignment');
        }

        const assignments: AssignmentResult[] = [];
        let staffIndex = 0;

        // 2. Assign clusters using Round-Robin strategy
        for (const cluster of clusters) {
            const shopIds = Array.isArray(cluster.shops[0]) || typeof cluster.shops[0] === 'string' 
                ? cluster.shops as string[] 
                : (cluster.shops as { id: string }[]).map(s => s.id);
            
            const shopCount = shopIds.length;
            let assigned = false;
            let attempts = 0;

            while (!assigned && attempts < staff.length) {
                const currentStaff = staff[staffIndex];
                
                // 3. Capacity Validation
                // Using 20 as default since max_stops is not in the canonical schema
                if (shopCount <= 20) {
                    assignments.push({
                        staff_id: currentStaff.id,
                        cluster_id: cluster.cluster_id,
                        shops: shopIds
                    });
                    assigned = true;
                }

                // Increment staff index for round-robin
                staffIndex = (staffIndex + 1) % staff.length;
                attempts++;
            }

            if (!assigned) {
                throw new Error(`Cluster ${cluster.cluster_id} exceeds capacity of all available staff (Size: ${shopCount})`);
            }
        }

        return assignments;
    }
}
