import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventCategory, EntityType } from '../constants/events';

export type AuditEventParams = {
    tenant_id: string;
    user_id: string | null;
    event_type: string;
    event_category: EventCategory;
    entity_type?: EntityType | string;
    entity_id?: string;
    metadata?: Record<string, any>;
};

export class AuditLoggerService {
    constructor(private eventJournalRepo: EventJournalRepository) {}

    /**
     * Standardized method to log events to the authoritative event_journal.
     */
    async logEvent(params: AuditEventParams): Promise<void> {
        try {
            await this.eventJournalRepo.create({
                tenant_id: params.tenant_id,
                user_id: params.user_id,
                event_type: params.event_type,
                event_category: params.event_category,
                entity_type: params.entity_type,
                entity_id: params.entity_id,
                metadata: {
                    ...params.metadata,
                    captured_at: new Date().toISOString()
                }
            });
        } catch (error: any) {
            console.error('[AuditLoggerService] Unexpected error during logging:', error.message);
        }
    }

    // Specialized helpers for common event types

    async logLifecycle(tenantId: string, userId: string | null, eventType: string, meta?: any) {
        return this.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: eventType,
            event_category: EventCategory.Tenant,
            metadata: meta
        });
    }

    async logAccess(tenantId: string, userId: string | null, eventType: string, meta?: any) {
        return this.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: eventType,
            event_category: EventCategory.Access,
            metadata: meta
        });
    }

    async logConfig(tenantId: string, userId: string | null, eventType: string, meta?: any) {
        return this.logEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: eventType,
            event_category: EventCategory.Config,
            metadata: meta
        });
    }
}
