import { MembershipRepository } from '../repositories/MembershipRepository';
import { EventJournalService } from './EventJournalService';
import { TenantMembership } from '../types';
import { EventCategory, EntityType } from '../constants/events';

export class MembershipService {
    constructor(
        private membershipRepo: MembershipRepository,
        private eventJournal: EventJournalService
    ) { }

    async getUserTenants(userId: string): Promise<TenantMembership[]> {
        return this.membershipRepo.findByUserId(userId);
    }

    async getTenantMembers(tenantId: string): Promise<TenantMembership[]> {
        return this.membershipRepo.findByTenantId(tenantId);
    }

    async addMember(tenantId: string, userId: string, role: string): Promise<TenantMembership | null> {
        const membership = await this.membershipRepo.create({
            tenant_id: tenantId,
            user_id: userId,
            role: role.toUpperCase() as any,
            status: 'ACTIVE'
        });

        if (membership) {
            await this.eventJournal.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                event_type: 'TenantAccessGranted',
                event_category: EventCategory.Access,
                entity_type: EntityType.Tenant,
                entity_id: tenantId,
                metadata: { membership_id: membership.id, role }
            });
        }

        return membership;
    }

    async removeMember(tenantId: string, membershipId: string, actorUserId: string): Promise<void> {
        await this.membershipRepo.delete(membershipId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantAccessRevoked',
            event_category: EventCategory.Access,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: { membership_id: membershipId }
        });
    }
}
