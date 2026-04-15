import { UserRepository } from '../repositories/UserRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { IdentityMeResponse } from '../types';

export class IdentityService {
    constructor(
        private userRepo: UserRepository,
        private membershipRepo: MembershipRepository,
        private tenantRepo: TenantRepository,
        private staffRepo: StaffRepository
    ) { }

    async resolveIdentity(userId: string, tenantId?: string): Promise<IdentityMeResponse> {
        const user = await this.userRepo.findById(userId);
        if (!user) throw new Error('User not found');

        const memberships = await this.membershipRepo.findByUserId(userId);
        if (memberships.length === 0) throw new Error('No tenant memberships found for user');

        // If tenantId is provided, use it. Otherwise, use the first membership.
        const membership = tenantId
            ? memberships.find(m => m.tenant_id === tenantId)
            : memberships[0];

        if (!membership) throw new Error(`User not a member of tenant ${tenantId}`);

        const tenant = await this.tenantRepo.findById(membership.tenant_id);
        if (!tenant) throw new Error('Tenant not found');

        const staffProfile = await this.staffRepo.findByTenantAndUserId(membership.tenant_id, userId);

        return {
            user,
            tenant_membership: membership,
            tenant,
            staff_profile: staffProfile
        };
    }
}
