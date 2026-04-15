import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantBootstrapService } from '../../src/services/TenantBootstrapService';

const mockSettingsRepo = {
    findByTenantId: vi.fn(),
    create: vi.fn(),
    update: vi.fn()
};
const mockShopRepo = {
    findByTenantId: vi.fn(),
    create: vi.fn()
};
const mockSkuRepo = {
    findByTenantId: vi.fn(),
    create: vi.fn()
};
const mockStaffRepo = {
    findByTenantAndUserId: vi.fn(),
    findByTenantId: vi.fn(),
    create: vi.fn()
};
const mockEventRepo = {
    logEvent: vi.fn()
};
const mockTenantRepo = {
    findById: vi.fn()
};

describe('TenantBootstrapService', () => {
    let service: TenantBootstrapService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantBootstrapService(
            mockSettingsRepo as any,
            mockShopRepo as any,
            mockSkuRepo as any,
            mockStaffRepo as any,
            mockEventRepo as any,
            mockTenantRepo as any
        );
    });

    it('should successfully bootstrap a new tenant', async () => {
        mockSettingsRepo.findByTenantId.mockResolvedValue(null);
        mockSettingsRepo.create.mockResolvedValue({ settings: { bootstrap_complete: false } });
        mockSettingsRepo.update.mockResolvedValue({ settings: { bootstrap_complete: true } });
        mockShopRepo.findByTenantId.mockResolvedValue([]);
        mockSkuRepo.findByTenantId.mockResolvedValue([]);
        mockStaffRepo.findByTenantAndUserId.mockResolvedValue(null);

        const result = await service.bootstrap('t1', 'u1');

        expect(result.shop_registry_initialized).toBe(true);
        expect(result.sku_catalog_initialized).toBe(true);
        expect(result.staff_structure_initialized).toBe(true);

        expect(mockSettingsRepo.create).toHaveBeenCalled();
        expect(mockShopRepo.create).toHaveBeenCalled();
        expect(mockSkuRepo.create).toHaveBeenCalled();
        expect(mockStaffRepo.create).toHaveBeenCalled();
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantBootstrapCompleted'
        }));
    });

    it('should skip bootstrap if already complete', async () => {
        mockSettingsRepo.findByTenantId.mockResolvedValue({ settings: { bootstrap_complete: true } });
        mockShopRepo.findByTenantId.mockResolvedValue([{ registry_initialized: true }]);
        mockSkuRepo.findByTenantId.mockResolvedValue({ catalog_initialized: true });
        mockStaffRepo.findByTenantId.mockResolvedValue([{ id: 's1' }]);

        const result = await service.bootstrap('t1', 'u1');

        expect(result.shop_registry_initialized).toBe(true);
        expect(mockShopRepo.create).not.toHaveBeenCalled();
    });

    it('should return current configuration', async () => {
        mockSettingsRepo.findByTenantId.mockResolvedValue({ settings: { timezone: 'UTC' } });
        mockShopRepo.findByTenantId.mockResolvedValue([{ registry_initialized: true }]);
        mockSkuRepo.findByTenantId.mockResolvedValue({ catalog_initialized: true });
        mockStaffRepo.findByTenantId.mockResolvedValue([{ id: 's1' }]);

        const result = await service.getConfiguration('t1');

        expect(result.tenant_settings.settings.timezone).toBe('UTC');
        expect(result.shop_registry_initialized).toBe(true);
        expect(result.sku_catalog_initialized).toBe(true);
        expect(result.staff_structure_initialized).toBe(true);
    });
});
