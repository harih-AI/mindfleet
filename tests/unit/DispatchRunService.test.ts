import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchRunService } from '../../src/services/dispatch_run_service';

const mockDispatchRunRepo = {
    findByDate: vi.fn(),
    create: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('DispatchRunService', () => {
    let service: DispatchRunService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchRunService(
            mockDispatchRunRepo as any,
            mockEventRepo as any
        );
    });

    it('should create a dispatch run successfully with draft status', async () => {
        const tenantId = 'tenant-1';
        const userId = 'user-1';
        const dispatchDate = '2026-03-15';
        const mockedRun = { id: 'run-1', tenant_id: tenantId, dispatch_date: dispatchDate, status: 'draft', created_by: userId };

        mockDispatchRunRepo.findByDate.mockResolvedValue(null);
        mockDispatchRunRepo.create.mockResolvedValue(mockedRun);

        const result = await service.createDispatchRun(tenantId, userId, dispatchDate);

        expect(mockDispatchRunRepo.findByDate).toHaveBeenCalledWith(tenantId, dispatchDate);
        expect(mockDispatchRunRepo.create).toHaveBeenCalledWith(tenantId, dispatchDate, userId);
        expect(result.status).toBe('draft');
        expect(result).toStrictEqual(mockedRun);

        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'DispatchRunCreated',
            metadata: {
                dispatch_run_id: 'run-1',
                dispatch_date: dispatchDate,
                status: 'draft'
            }
        });
    });

    it('should throw error if dispatch run already exists for the given date (duplicate prevention)', async () => {
        const tenantId = 'tenant-1';
        const userId = 'user-1';
        const dispatchDate = '2026-03-15';
        const mockedExistingRun = { id: 'run-1', tenant_id: tenantId, dispatch_date: dispatchDate, status: 'draft', created_by: userId };

        mockDispatchRunRepo.findByDate.mockResolvedValue(mockedExistingRun);

        await expect(service.createDispatchRun(tenantId, userId, dispatchDate)).rejects.toThrow('A dispatch run already exists for this date.');
        expect(mockDispatchRunRepo.findByDate).toHaveBeenCalledWith(tenantId, dispatchDate);
        expect(mockDispatchRunRepo.create).not.toHaveBeenCalled();
        expect(mockEventRepo.logEvent).not.toHaveBeenCalled();
    });
});
