import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StaffService } from '../../src/services/StaffService';

const mockStaffRepo = {
    findByTenantAndUserId: vi.fn(),
    create: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('StaffService', () => {
    let service: StaffService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new StaffService(mockStaffRepo as any, mockEventRepo as any);
    });

    it('should get profile', async () => {
        mockStaffRepo.findByTenantAndUserId.mockResolvedValue({ user_id: 'u-1', full_name: 'John Doe' });
        const result = await service.getProfile('t-1', 'u-1');
        expect(result.full_name).toBe('John Doe');
    });

    it('should create profile and log event', async () => {
        mockStaffRepo.create.mockResolvedValue({ id: 's-1', user_id: 'u-1', full_name: 'John Doe' });
        const result = await service.createProfile('t-1', { user_id: 'u-1', full_name: 'John Doe' });
        expect(result.id).toBe('s-1');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'StaffProfileCreated',
            tenant_id: 't-1'
        }));

    });

    it('should throw error if profile not found', async () => {
        mockStaffRepo.findByTenantAndUserId.mockResolvedValue(null);
        await expect(service.getProfile('t-1', 'u-1')).rejects.toThrow('Staff profile for user u-1 in tenant t-1 not found');
    });
});
