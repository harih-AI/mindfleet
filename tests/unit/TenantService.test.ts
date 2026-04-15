import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantService } from '../../src/services/TenantService';

const mockTenantRepo = {
    findById: vi.fn(),
    getSettings: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('TenantService', () => {
    let service: TenantService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantService(mockTenantRepo as any, mockEventRepo as any);
    });

    it('should get tenant by id', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't-1', name: 'T1' });
        const result = await service.getTenant('t-1');
        expect(result.id).toBe('t-1');
    });

    it('should throw if tenant not found', async () => {
        mockTenantRepo.findById.mockResolvedValue(null);
        await expect(service.getTenant('t-1')).rejects.toThrow('Tenant t-1 not found');
    });

    it('should get tenant settings', async () => {
        mockTenantRepo.getSettings.mockResolvedValue({ tenant_id: 't-1', settings: {} });
        const result = await service.getTenantSettings('t-1');
        expect(result.tenant_id).toBe('t-1');
    });

    it('should throw if tenant settings not found', async () => {
        mockTenantRepo.getSettings.mockResolvedValue(null);
        await expect(service.getTenantSettings('t-1')).rejects.toThrow('Settings for tenant t-1 not found');
    });
});
