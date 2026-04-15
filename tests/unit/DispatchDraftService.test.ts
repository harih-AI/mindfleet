import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchDraftService, DraftData } from '../../src/services/dispatch_draft_service';

const mockDispatchRunRepo = {
    findByDate: vi.fn(),
    create: vi.fn(),
};

const mockDispatchAssignmentRepo = {
    createMany: vi.fn(),
    deleteByRunId: vi.fn(),
};

const mockDispatchStopRepo = {
    createMany: vi.fn(),
    deleteByRunId: vi.fn(),
};

describe('DispatchDraftService', () => {
    let service: DispatchDraftService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchDraftService(
            mockDispatchRunRepo as any,
            mockDispatchAssignmentRepo as any,
            mockDispatchStopRepo as any
        );
    });

    it('should save a dispatch draft successfully (new run + hierarchical)', async () => {
        const tenantId = 'tenant-1';
        const userId = 'user-1';
        const data: DraftData = {
            dispatchDate: '2026-03-20',
            assignments: [{ 
                staff_id: 'staff-1', 
                stops: [{ shop_id: 'shop-1', stop_order: 1 }] 
            }]
        };

        const mockRun = { id: 'run-1', tenant_id: tenantId, dispatch_date: data.dispatchDate, dispatch_version: 1 };
        mockDispatchRunRepo.findByDate.mockResolvedValue(null);
        mockDispatchRunRepo.create.mockResolvedValue(mockRun);
        mockDispatchAssignmentRepo.createMany.mockResolvedValue([{ id: 'as-1' }]);

        const result = await service.saveDraft(tenantId, userId, data);

        expect(mockDispatchRunRepo.create).toHaveBeenCalled();
        expect(mockDispatchAssignmentRepo.deleteByRunId).toHaveBeenCalledWith(tenantId, 'run-1');
        expect(mockDispatchAssignmentRepo.createMany).toHaveBeenCalledWith([expect.objectContaining({ staff_id: 'staff-1' })]);
        expect(mockDispatchStopRepo.createMany).toHaveBeenCalledWith([expect.objectContaining({ assignment_id: 'as-1', shop_id: 'shop-1' })]);
        expect(result).toEqual(mockRun);
    });
});
