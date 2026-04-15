import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OnboardingService } from '../../src/services/OnboardingService';

const mockTenantRepo = { findById: vi.fn(), updateStatus: vi.fn(), update: vi.fn() };
const mockEventRepo = { logEvent: vi.fn() };
const mockSettingsRepo = { findByTenantId: vi.fn(), update: vi.fn() };
const mockUsageRepo = { findByTenantId: vi.fn(), upsert: vi.fn() };
const mockStaffRepo = { findByTenantId: vi.fn(), bulkUpsert: vi.fn() };
const mockShopRepo = { bulkUpsert: vi.fn() };
const mockSkuRepo = { bulkUpsert: vi.fn() };

describe('OnboardingService', () => {
    let service: OnboardingService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new OnboardingService(
            mockTenantRepo as any, 
            mockEventRepo as any,
            mockSettingsRepo as any,
            mockUsageRepo as any,
            mockStaffRepo as any,
            mockShopRepo as any,
            mockSkuRepo as any
        );
    });

    it('should transition to registered', async () => {
        await service.transitionToRegistered('t1', 'u1');
        expect(mockTenantRepo.updateStatus).toHaveBeenCalledWith('t1', 'REGISTERED');
    });

    it('should transition to ready', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'REGISTERED' });
        await service.transitionToReady('t1', 'u1');
        expect(mockTenantRepo.updateStatus).toHaveBeenCalledWith('t1', 'READY');
    });

    it('should activate tenant from ready state', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'READY' });
        await service.activateTenant('t1', 'u1');
        expect(mockTenantRepo.updateStatus).toHaveBeenCalledWith('t1', 'ACTIVE');
    });

    it('should activate tenant from registered state', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'REGISTERED' });
        await service.activateTenant('t1', 'u1');
        expect(mockTenantRepo.updateStatus).toHaveBeenCalledWith('t1', 'ACTIVE');
    });

    it('should throw if activating tenant from invalid state', async () => {
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'PENDING' });
        await expect(service.activateTenant('t1', 'u1'))
            .rejects.toThrow('Tenant must be in READY or REGISTERED state to activate');
    });
});
