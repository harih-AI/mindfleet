import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventCategory, EntityType, EventType } from '../constants/events';

export interface InventoryEventPayload {
    tenant_id: string;
    user_id: string | null;
    event_type: 'InventoryAllocated' | 'InventoryAdjusted';
    entity_id: string;
    metadata: Record<string, any>;
}

export class InventoryEventLogger {
    constructor(private eventJournalRepo: EventJournalRepository) {}

    /**
     * Logs an inventory-related event to the event journal.
     */
    async logInventoryEvent(payload: InventoryEventPayload): Promise<void> {
        try {
            if (!payload.tenant_id) {
                console.error('[InventoryEventLogger] Missing tenant_id');
                return;
            }

            await this.eventJournalRepo.create({
                tenant_id: payload.tenant_id,
                user_id: payload.user_id,
                event_type: payload.event_type,
                event_category: EventCategory.Inventory,
                entity_type: EntityType.InventoryBatch,
                entity_id: payload.entity_id,
                metadata: payload.metadata
            });
            
            console.log(`[InventoryEventLogger] Logged ${payload.event_type} for tenant ${payload.tenant_id}`);
        } catch (error: any) {
            console.error(`[InventoryEventLogger] Failed to log inventory event: ${error.message}`);
        }
    }

    async logAllocation(
        tenantId: string, 
        userId: string | null, 
        details: { dispatch_run_id: string; sku_id: string; batch_id: string; allocated_quantity: number }
    ): Promise<void> {
        await this.logInventoryEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'InventoryAllocated',
            entity_id: details.batch_id,
            metadata: details
        });
    }

    async logAdjustment(
        tenantId: string, 
        userId: string | null, 
        details: { sku_id: string; batch_id: string; adjustment_quantity: number; reason: string }
    ): Promise<void> {
        await this.logInventoryEvent({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'InventoryAdjusted',
            entity_id: details.batch_id,
            metadata: details
        });
    }
}
