import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournal, EventCategory } from '../types';
import { EventType, EntityType } from '../constants/events';

export class EventJournalService {
    constructor(private repository: EventJournalRepository) {}

    async logEvent(params: {
        tenant_id: string;
        user_id?: string | null;
        event_type: string;
        event_category: EventCategory;
        entity_type: string;
        entity_id: string;
        metadata?: Record<string, any>;
    }): Promise<EventJournal> {
        // 1. Validation
        if (!params.event_type) {
            throw new Error('Event type is required');
        }
        if (!params.entity_type) {
            throw new Error('Entity type is required');
        }
        if (!params.entity_id) {
            throw new Error('Entity ID is required');
        }
        if (!params.event_category) {
            throw new Error('Event category is required');
        }

        // 2. Persist
        return await this.repository.create({
            tenant_id: params.tenant_id,
            user_id: params.user_id || null,
            event_type: params.event_type,
            event_category: params.event_category,
            entity_type: params.entity_type,
            entity_id: params.entity_id,
            metadata: params.metadata || {}
        });
    }

    async getHistory(entityType: string, entityId: string): Promise<EventJournal[]> {
        return await this.repository.findByEntity(entityType, entityId);
    }

    async getChronologicalHistory(entityType: string, entityId: string): Promise<EventJournal[]> {
        return await this.repository.findByEntityChronological(entityType, entityId);
    }
}
