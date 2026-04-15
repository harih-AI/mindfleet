import { TenantRepository } from '../repositories/TenantRepository';
import { EventJournalService } from './EventJournalService';
import { EventCategory, EntityType } from '../constants/events';

export class TenantLifecycleService {
    constructor(
        private tenantRepo: TenantRepository,
        private eventJournal: EventJournalService
    ) { }

    async activate(tenantId: string, actorUserId: string): Promise<void> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');

        if (tenant.status === 'ARCHIVED') {
            throw new Error('Cannot activate archived tenant without admin override');
        }

        await this.tenantRepo.update(tenantId, {
            status: 'ACTIVE',
            suspended_at: undefined
        });

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantActivated',
            event_category: EventCategory.Tenant,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                previous_status: tenant.status
            }
        });
    }

    async suspend(tenantId: string, actorUserId: string): Promise<void> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');

        if (tenant.status === 'SUSPENDED') throw new Error('Tenant is already suspended');

        await this.tenantRepo.update(tenantId, {
            status: 'SUSPENDED',
            suspended_at: new Date().toISOString()
        });

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantSuspended',
            event_category: EventCategory.Tenant,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                previous_status: tenant.status
            }
        });
    }

    async archive(tenantId: string, actorUserId: string): Promise<void> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');

        if (tenant.status === 'ARCHIVED') throw new Error('Tenant is already archived');

        await this.tenantRepo.update(tenantId, {
            status: 'ARCHIVED',
            archived_at: new Date().toISOString()
        });

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantArchived',
            event_category: EventCategory.Tenant,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                previous_status: tenant.status
            }
        });
    }
}
