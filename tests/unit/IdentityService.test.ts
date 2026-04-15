import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IdentityService } from '../../src/services/IdentityService';

const mockUserRepo = {
    findById: vi.fn(),
};

const mockMembershipRepo = {
    findByUserId: vi.fn(),
};

const mockTenantRepo = {
    findById: vi.fn(),
};

const mockStaffRepo = {
    findByTenantAndUserId: vi.fn(),
};

describe('IdentityService', () => {
    let service: IdentityService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new IdentityService(
            mockUserRepo as any,
            mockMembershipRepo as any,
            mockTenantRepo as any,
            mockStaffRepo as any
        );
    });

    it('should resolve identity correctly for a user with one tenant', async () => {
        const userId = 'user-1';
        const tenantId = 'tenant-1';

        mockUserRepo.findById.mockResolvedValue({ id: userId, email: 'test@example.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ id: 'm-1', user_id: userId, tenant_id: tenantId }]);
        mockTenantRepo.findById.mockResolvedValue({ id: tenantId, name: 'Tenant 1' });
        mockStaffRepo.findByTenantAndUserId.mockResolvedValue(null);

        const result = await service.resolveIdentity(userId);

        expect(result.user.id).toBe(userId);
        expect(result.tenant.id).toBe(tenantId);
        expect(result.tenant_membership.id).toBe('m-1');
        expect(result.staff_profile).toBeNull();
    });

    it('should resolve specific tenant if tenantId is provided (multi-tenant behavior)', async () => {
        const userId = 'user-1';
        const tenantId2 = 'tenant-2';

        mockUserRepo.findById.mockResolvedValue({ id: userId, email: 'test@example.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([
            { id: 'm-1', user_id: userId, tenant_id: 'tenant-1' },
            { id: 'm-2', user_id: userId, tenant_id: 'tenant-2' }
        ]);
        mockTenantRepo.findById.mockResolvedValue({ id: tenantId2, name: 'Tenant 2' });
        mockStaffRepo.findByTenantAndUserId.mockResolvedValue({ id: 's-1', user_id: userId });

        const result = await service.resolveIdentity(userId, tenantId2);

        expect(result.tenant.id).toBe(tenantId2);
        expect(result.tenant_membership.id).toBe('m-2');
        expect(result.staff_profile).not.toBeNull();
    });

    it('should throw error if user not found', async () => {
        mockUserRepo.findById.mockResolvedValue(null);
        await expect(service.resolveIdentity('invalid')).rejects.toThrow('User not found');
    });

    it('should throw error if no memberships found', async () => {
        mockUserRepo.findById.mockResolvedValue({ id: 'u1' });
        mockMembershipRepo.findByUserId.mockResolvedValue([]);
        await expect(service.resolveIdentity('u1')).rejects.toThrow('No tenant memberships found');
    });

    it('should throw error if requested tenantId is not in user memberships (tenant isolation)', async () => {
        mockUserRepo.findById.mockResolvedValue({ id: 'u1' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ id: 'm-1', tenant_id: 'tenant-1' }]);

        await expect(service.resolveIdentity('u1', 'tenant-2')).rejects.toThrow('User not a member of tenant tenant-2');
    });

    it('should throw error if tenant not found after membership check', async () => {
        mockUserRepo.findById.mockResolvedValue({ id: 'u1' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ id: 'm-1', tenant_id: 't-1' }]);
        mockTenantRepo.findById.mockResolvedValue(null);

        await expect(service.resolveIdentity('u1')).rejects.toThrow('Tenant not found');
    });
});
