import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchApprovalService } from '../../src/services/dispatch_approval_service';

const mockDispatchRunRepo = {
    findById: vi.fn(),
    approve: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('DispatchApprovalService', () => {
    let service: DispatchApprovalService;
    const tenantId = 't-1';
    const userId = 'u-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchApprovalService(mockDispatchRunRepo as any, mockEventRepo as any);
    });

    it('should approve a dispatch run successfully', async () => {
        const mockRun = { id: runId, status: 'planning', dispatch_date: '2026-03-20' };
        mockDispatchRunRepo.findById.mockResolvedValue(mockRun);
        mockDispatchRunRepo.approve.mockResolvedValue({ ...mockRun, status: 'approved', approved_at: '2026-03-12T10:00:00Z' });

        const result = await service.approveDispatch(tenantId, userId, 'ADMIN', runId);

        expect(result.status).toBe('approved');
        expect(mockDispatchRunRepo.approve).toHaveBeenCalledWith(tenantId, runId, userId);
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'DispatchApproved',
            metadata: expect.objectContaining({ dispatch_run_id: runId })
        }));
    });

    it('should reject if role is STAFF', async () => {
        await expect(service.approveDispatch(tenantId, userId, 'STAFF', runId))
            .rejects.toThrow('Unauthorized');
    });

    it('should reject if run not found', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue(null);
        await expect(service.approveDispatch(tenantId, userId, 'OWNER', runId))
            .rejects.toThrow('not found');
    });

    it('should reject if already approved', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue({ id: runId, status: 'approved' });
        await expect(service.approveDispatch(tenantId, userId, 'OWNER', runId))
            .rejects.toThrow('already approved');
    });

    it('should reject if in completed status', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue({ id: runId, status: 'COMPLETED' });
        await expect(service.approveDispatch(tenantId, userId, 'OWNER', runId))
            .rejects.toThrow('Invalid status');
    });
});
