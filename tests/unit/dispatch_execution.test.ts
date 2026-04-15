import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchExecutionService } from '../../src/services/dispatch_execution_service';

const mockDispatchRunRepo = {
    findById: vi.fn(),
    startExecution: vi.fn(),
};

const mockAssignmentRepo = {
    activateByRunId: vi.fn(),
};

const mockStopRepo = {
    activateByRunId: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('DispatchExecutionService', () => {
    let service: DispatchExecutionService;
    const tenantId = 't-1';
    const userId = 'u-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchExecutionService(
            mockDispatchRunRepo as any,
            mockAssignmentRepo as any,
            mockStopRepo as any,
            mockEventRepo as any
        );
    });

    it('should trigger dispatch execution successfully', async () => {
        const mockRun = { id: runId, status: 'APPROVED', dispatch_date: '2026-03-20' };
        mockDispatchRunRepo.findById.mockResolvedValue(mockRun);
        mockDispatchRunRepo.startExecution.mockResolvedValue({ ...mockRun, status: 'executing', execution_started_at: '2026-03-13T10:00:00Z' });

        const result = await service.executeDispatch(tenantId, userId, runId);

        expect(result.status).toBe('executing');
        expect(mockDispatchRunRepo.startExecution).toHaveBeenCalledWith(tenantId, runId);
        expect(mockAssignmentRepo.activateByRunId).toHaveBeenCalledWith(tenantId, runId);
        expect(mockStopRepo.activateByRunId).toHaveBeenCalledWith(tenantId, runId);
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'DispatchExecutionStarted',
            metadata: expect.objectContaining({ dispatch_run_id: runId })
        }));
    });

    it('should reject if run is not approved', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue({ id: runId, status: 'PLANNED' });
        await expect(service.executeDispatch(tenantId, userId, runId))
            .rejects.toThrow('must be APPROVED');
    });

    it('should reject if run not found', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue(null);
        await expect(service.executeDispatch(tenantId, userId, runId))
            .rejects.toThrow('not found');
    });

    it('should reject if already executing', async () => {
        mockDispatchRunRepo.findById.mockResolvedValue({ id: runId, status: 'executing' });
        await expect(service.executeDispatch(tenantId, userId, runId))
            .rejects.toThrow('already executing');
    });
});
