import { InventoryAllocationRepository } from '../repositories/InventoryAllocationRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { InventoryEventLogger } from './inventory_event_logger';
import { InventoryAllocation } from '../types';

export class FifoAllocationService {
    constructor(
        private allocationRepo: InventoryAllocationRepository,
        private lineItemRepo: DispatchLineItemRepository,
        private eventLogger?: InventoryEventLogger
    ) {}

    /**
     * Orchestrates the allocation of inventory for an entire dispatch run.
     * It fetches the demand from dispatch_line_items and sends it to the transactional FIFO engine.
     */
    async allocateForRun(tenantId: string, dispatchRunId: string, userId: string | null = null): Promise<InventoryAllocation[]> {
        // 1. Fetch all demand items for this run
        const lineItems = await this.lineItemRepo.findByRunId(tenantId, dispatchRunId);

        if (!lineItems || lineItems.length === 0) {
            throw new Error(`No line items found for dispatch run ${dispatchRunId}`);
        }

        // 2. Prepare payload for the RPC
        const demand = lineItems.map(item => ({
            sku_id: item.sku_id,
            quantity: item.quantity
        }));

        // 3. Execute transactional allocation
        try {
            const allocations = await this.allocationRepo.executeFifoAllocation(
                tenantId,
                dispatchRunId,
                demand
            );

            // 4. Log allocation events asynchronously (fire and forget)
            if (this.eventLogger) {
                allocations.forEach(alloc => {
                    this.eventLogger!.logAllocation(tenantId, userId, {
                        dispatch_run_id: dispatchRunId,
                        sku_id: alloc.sku_id,
                        batch_id: alloc.batch_id,
                        allocated_quantity: alloc.allocated_quantity
                    });
                });
            }

            return allocations;
        } catch (error: any) {
            throw error;
        }
    }

    async getAllocations(tenantId: string, dispatchRunId: string): Promise<InventoryAllocation[]> {
        return this.allocationRepo.findByRunId(tenantId, dispatchRunId);
    }
}
