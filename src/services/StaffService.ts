import { StaffRepository } from '../repositories/StaffRepository';
import { EventJournalService } from './EventJournalService';
import { StaffProfile } from '../types';
import { EventCategory } from '../constants/events';

export class StaffService {
    constructor(
        private staffRepo: StaffRepository,
        private eventJournal: EventJournalService
    ) { }

    async getProfile(tenantId: string, userId: string): Promise<StaffProfile> {
        const profile = await this.staffRepo.findByTenantAndUserId(tenantId, userId);
        if (!profile) throw new Error(`Staff profile for user ${userId} in tenant ${tenantId} not found`);
        return profile;
    }

    async createProfile(tenantId: string, profileData: Omit<StaffProfile, 'id' | 'created_at' | 'updated_at' | 'tenant_id'> | Partial<StaffProfile>): Promise<StaffProfile> {
        const fullName = profileData.full_name || 'New Staff Member';
        const profile = await this.staffRepo.create({
            ...profileData,
            full_name: fullName,
            tenant_id: tenantId,
            status: 'ACTIVE'
        });

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: profile.user_id || null,
            event_type: 'StaffProfileCreated',
            event_category: EventCategory.Tenant,
            entity_type: 'staff',
            entity_id: profile.id,
            metadata: { staff_code: profile.staff_code }
        });

        return profile;
    }

    async updateProfile(tenantId: string, id: string, profileData: Partial<StaffProfile>): Promise<StaffProfile> {
        const profile = await this.staffRepo.update(tenantId, id, profileData);
        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: profile.user_id || null,
            event_type: 'StaffProfileUpdated',
            event_category: EventCategory.Tenant,
            entity_type: 'staff',
            entity_id: profile.id,
            metadata: { fields_updated: Object.keys(profileData) }
        });
        return profile;
    }

    async deleteProfile(tenantId: string, id: string): Promise<void> {
        await this.staffRepo.delete(tenantId, id);
        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            event_type: 'StaffProfileDeleted',
            event_category: EventCategory.Tenant,
            entity_type: 'staff',
            entity_id: id
        });
    }

    async listStaff(tenantId: string): Promise<StaffProfile[]> {
        return this.staffRepo.findByTenantId(tenantId);
    }
}


