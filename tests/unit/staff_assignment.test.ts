import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StaffAssignmentService } from '../../src/services/staff_assignment_service';
import { StaffProfile } from '../../src/types';

describe('StaffAssignmentService', () => {
    let service: StaffAssignmentService;
    const mockStaffRepo = {
        findActiveDeliveryStaff: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new StaffAssignmentService(mockStaffRepo as any);
    });

    const tenantId = 't-1';
    const runId = 'r-1';

    it('should assign clusters to staff using round-robin', async () => {
        const staff: Partial<StaffProfile>[] = [
            { id: 'st-1', max_stops: 10 },
            { id: 'st-2', max_stops: 10 },
        ];
        const clusters = [
            { cluster_id: 'c-1', shops: ['s1', 's2'] },
            { cluster_id: 'c-2', shops: ['s3', 's4'] },
            { cluster_id: 'c-3', shops: ['s5', 's6'] },
        ];

        mockStaffRepo.findActiveDeliveryStaff.mockResolvedValue(staff);

        const assignments = await service.assignClusters(tenantId, runId, clusters);

        expect(assignments).toHaveLength(3);
        expect(assignments[0]).toEqual(expect.objectContaining({ staff_id: 'st-1', cluster_id: 'c-1' }));
        expect(assignments[1]).toEqual(expect.objectContaining({ staff_id: 'st-2', cluster_id: 'c-2' }));
        expect(assignments[2]).toEqual(expect.objectContaining({ staff_id: 'st-1', cluster_id: 'c-3' }));
    });

    it('should throw if any cluster exceeds staff capacity', async () => {
        const staff: Partial<StaffProfile>[] = [
            { id: 'st-1', max_stops: 2 },
        ];
        const clusters = [
            { cluster_id: 'c-1', shops: ['s1', 's2', 's3'] }, // 3 shops > 2 max_stops
        ];

        mockStaffRepo.findActiveDeliveryStaff.mockResolvedValue(staff);

        await expect(service.assignClusters(tenantId, runId, clusters))
            .rejects.toThrow('exceeds capacity');
    });

    it('should throw if no staff available', async () => {
        mockStaffRepo.findActiveDeliveryStaff.mockResolvedValue([]);
        await expect(service.assignClusters(tenantId, runId, [{ cluster_id: 'c-1', shops: [] }]))
            .rejects.toThrow('No active delivery staff available');
    });
});
