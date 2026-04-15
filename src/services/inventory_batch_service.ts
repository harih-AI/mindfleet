import { InventoryBatchRepository } from '../repositories/InventoryBatchRepository';
import { InventoryEventLogger } from './inventory_event_logger';
import { InventoryBatch } from '../types';

export interface AllocationResult {
    batch_id: string;
    allocated_quantity: number;
}

export class InventoryBatchService {
    constructor(
        private batchRepo: InventoryBatchRepository,
        private eventLogger?: InventoryEventLogger
    ) {}

    async adjustInventory(
        tenantId: string,
        userId: string | null,
        data: {
            batch_id: string;
            adjustment_quantity: number;
            reason: string;
        }
    ): Promise<void> {
        const batch = await this.batchRepo.findById(tenantId, data.batch_id);
        if (!batch) throw new Error(`Batch ${data.batch_id} not found`);

        const newQuantity = batch.remaining_quantity + data.adjustment_quantity;
        if (newQuantity < 0) throw new Error('Adjustment would result in negative inventory');

        await this.batchRepo.updateRemainingQuantity(batch.id, newQuantity);

        if (this.eventLogger) {
            await this.eventLogger.logAdjustment(tenantId, userId, {
                sku_id: batch.sku_id,
                batch_id: batch.id,
                adjustment_quantity: data.adjustment_quantity,
                reason: data.reason
            });
        }
    }

    async createBatch(tenantId: string, data: {
        warehouse_id: string;
        sku_id: string;
        batch_number: string;
        quantity: number;
        expiry_date: string;
    }): Promise<InventoryBatch> {
        // Basic validation
        if (data.quantity <= 0) throw new Error('Quantity must be greater than zero');
        
        const expiryDate = new Date(data.expiry_date);
        if (expiryDate < new Date()) {
          // Marking as expired immediately if created with past date, 
          // but repo default is 'active'. We'll let business logic handle it.
        }

        return this.batchRepo.create({
            tenant_id: tenantId,
            ...data
        });
    }

    /**
     * Allocates inventory for a SKU across multiple batches following FIFO rules.
     */
    async allocateInventory(
        tenantId: string, 
        warehouseId: string, 
        skuId: string, 
        requestedQty: number
    ): Promise<AllocationResult[]> {
        const availableBatches = await this.batchRepo.findFIFOAvailable(tenantId, skuId, warehouseId);
        
        let totalAvailable = availableBatches.reduce((sum, b) => sum + b.remaining_quantity, 0);
        if (totalAvailable < requestedQty) {
            throw new Error(`Insufficient inventory for SKU ${skuId}. Requested: ${requestedQty}, Available: ${totalAvailable}`);
        }

        const allocations: AllocationResult[] = [];
        let remainingToAllocate = requestedQty;

        for (const batch of availableBatches) {
            if (remainingToAllocate <= 0) break;

            const allocationFromThisBatch = Math.min(batch.remaining_quantity, remainingToAllocate);
            
            // Update the batch in DB
            await this.batchRepo.updateRemainingQuantity(
                batch.id, 
                batch.remaining_quantity - allocationFromThisBatch
            );

            allocations.push({
                batch_id: batch.id,
                allocated_quantity: allocationFromThisBatch
            });

            remainingToAllocate -= allocationFromThisBatch;
        }

        return allocations;
    }

    async listInventory(tenantId: string): Promise<any[]> {
        const batches = await this.batchRepo.findByTenantId(tenantId);
        
        return batches.map(b => ({
            batch_id: b.id,
            sku_id: b.sku_id,
            sku_name: (b.skus as any)?.name || 'Unknown Product',
            category: 'General', 
            quantity_on_hand: b.quantity,
            quantity_allocated: b.quantity - b.remaining_quantity,
            quantity_available: b.remaining_quantity,
            received_date: b.created_at,
            expiry_date: b.expiry_date,
            status: b.status === 'active' ? 'available' : b.status
        }));
    }

    async updateBatch(tenantId: string, id: string, data: any): Promise<InventoryBatch> {
        // Verify existence and strictly bind to tenant
        const existing = await this.batchRepo.findById(tenantId, id);
        if (!existing) throw new Error('Inventory batch not found');

        // Whitelist safe fields. Do NOT allow tenant_id, id, quantity, or remaining_quantity.
        // Quantity changes must go through adjustInventory.
        const safeData: Partial<InventoryBatch> = {};
        
        const batchNumber = data.batchNumber || data.batch_number;
        const expiryDate = data.expiryDate || data.expiry_date;
        const warehouseId = data.warehouseId || data.warehouse_id;
        const status = data.status;

        if (batchNumber !== undefined) safeData.batch_number = batchNumber;
        if (expiryDate !== undefined) safeData.expiry_date = expiryDate;
        if (warehouseId !== undefined) safeData.warehouse_id = warehouseId;
        if (status !== undefined && ['active', 'expired', 'depleted'].includes(status)) {
            safeData.status = status;
        }

        if (Object.keys(safeData).length === 0) {
            return existing;
        }

        return this.batchRepo.update(tenantId, id, safeData);
    }

    async deleteBatch(tenantId: string, id: string): Promise<void> {
        return this.batchRepo.delete(tenantId, id);
    }
}
