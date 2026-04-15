import { ShopRepository } from '../repositories/ShopRepository';
import { EventJournalService } from './EventJournalService';
import { Shop } from '../types';
import { EventType, EventCategory, EntityType } from '../constants/events';

export class ShopService {
    constructor(
        private shopRepo: ShopRepository,
        private eventJournal: EventJournalService
    ) { }

    async listShops(tenantId: string): Promise<Shop[]> {
        return this.shopRepo.findByTenantId(tenantId);
    }

    async getShop(tenantId: string, shopId: string): Promise<Shop | null> {
        return this.shopRepo.findById(tenantId, shopId);
    }

    async updateShop(tenantId: string, shopId: string, updates: Partial<Shop>, actorUserId: string): Promise<Shop> {
        const shop = await this.shopRepo.update(tenantId, shopId, updates);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'ShopUpdated',
            event_category: EventCategory.Tenant,
            entity_type: 'shop',
            entity_id: shopId,
            metadata: { updates }
        });

        return shop;
    }

    async deleteShop(tenantId: string, shopId: string, actorUserId: string): Promise<void> {
        await this.shopRepo.delete(tenantId, shopId);

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'ShopDeleted',
            event_category: EventCategory.Tenant,
            entity_type: 'shop',
            entity_id: shopId
        });
    }
}
