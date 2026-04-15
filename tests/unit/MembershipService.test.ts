import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MembershipService } from '../../src/services/MembershipService';

const mockMembershipRepo = {
    findByUserId: vi.fn(),
    findByTenantId: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
};

const mockEventRepo = {
    logEvent: vi.fn(),
};

describe('MembershipService', () => {
    let service: MembershipService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new MembershipService(mockMembershipRepo as any, mockEventRepo as any);
    });

    it('should add member and log event', async () => {
        const tenantId = 't-1';
        const userId = 'u-1';
        const role = 'admin';
        mockMembershipRepo.create.mockResolvedValue({ id: 'm-1', tenant_id: tenantId, user_id: userId, role });

        const result = await service.addMember(tenantId, userId, role);

        expect(result?.id).toBe('m-1');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantAccessGranted',
            event_category: 'ACCESS',
            tenant_id: tenantId
        }));
    });

    it('should remove member and log event', async () => {
        const tenantId = 't-1';
        const membershipId = 'm-1';

        await service.removeMember(tenantId, membershipId);

        expect(mockMembershipRepo.delete).toHaveBeenCalledWith(membershipId);
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantAccessRevoked',
            event_category: 'ACCESS',
            tenant_id: tenantId
        }));

    });

    it('should return user tenants', async () => {
        mockMembershipRepo.findByUserId.mockResolvedValue([{ id: 'm-1' }]);
        const result = await service.getUserTenants('u-1');
        expect(result).toHaveLength(1);
        expect(mockMembershipRepo.findByUserId).toHaveBeenCalledWith('u-1');
    });

    it('should return tenant members', async () => {
        mockMembershipRepo.findByTenantId.mockResolvedValue([{ id: 'm-1' }]);
        const result = await service.getTenantMembers('t-1');
        expect(result).toHaveLength(1);
        expect(mockMembershipRepo.findByTenantId).toHaveBeenCalledWith('t-1');
    });

    it('should not log event if member creation fails', async () => {
        mockMembershipRepo.create.mockResolvedValue(null);
        const result = await service.addMember('t-1', 'u-1', 'admin');
        expect(result).toBeNull();
        expect(mockEventRepo.logEvent).not.toHaveBeenCalled();
    });
});
