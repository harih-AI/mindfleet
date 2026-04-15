import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantLifecycleService } from '../../src/services/TenantLifecycleService';

const mockTenantRepo = {
    findById: vi.fn(),
    update: vi.fn()
};

const mockEventRepo = {
    logEvent: vi.fn()
};

describe('TenantLifecycleService', () => {
    let service: TenantLifecycleService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantLifecycleService(
            mockTenantRepo as any,
            mockEventRepo as any
        );
    });

    it('should activate a tenant successfully', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'SUSPENDED' });
        mockTenantRepo.update.mockResolvedValue(undefined);

        await service.activate('t1', 'u1');

        expect(mockTenantRepo.update).toHaveBeenCalledWith('t1', expect.objectContaining({
            status: 'ACTIVE'
        }));
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantActivated',
            event_category: 'TENANT'
        }));
    });

    it('should throw when activating archived tenant', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ARCHIVED' });

        await expect(service.activate('t1', 'u1'))
            .rejects.toThrow('Cannot activate archived tenant');
    });

    it('should suspend a tenant successfully', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ACTIVE' });
        mockTenantRepo.update.mockResolvedValue(undefined);

        await service.suspend('t1', 'u1');

        expect(mockTenantRepo.update).toHaveBeenCalledWith('t1', expect.objectContaining({
            status: 'SUSPENDED'
        }));
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantSuspended',
            event_category: 'TENANT'
        }));
    });

    it('should throw if already suspended', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'SUSPENDED' });

        await expect(service.suspend('t1', 'u1'))
            .rejects.toThrow('already suspended');
    });

    it('should archive a tenant successfully', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ACTIVE' });
        mockTenantRepo.update.mockResolvedValue(undefined);

        await service.archive('t1', 'u1');

        expect(mockTenantRepo.update).toHaveBeenCalledWith('t1', expect.objectContaining({
            status: 'ARCHIVED'
        }));
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantArchived',
            event_category: 'TENANT'
        }));
    });
});
