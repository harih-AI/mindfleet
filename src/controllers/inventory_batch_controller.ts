import { FastifyRequest, FastifyReply } from 'fastify';
import { InventoryBatchService } from '../services/inventory_batch_service';

export class InventoryBatchController {
    constructor(private service: InventoryBatchService) {}

    async create(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const body = request.body as any;
        const normalizedData = {
            warehouse_id: body.warehouseId || body.warehouse_id,
            sku_id: body.skuId || body.sku_id,
            batch_number: body.batchNumber || body.batch_number,
            quantity: body.quantity,
            expiry_date: body.expiryDate || body.expiry_date
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            const batch = await this.service.createBatch(tenantId, normalizedData);
            return reply.code(201).send(batch);
        } catch (error: any) {
            return reply.code(400).send({ 
                error: error.message,
                code: 'BATCH_CREATION_FAILED'
            });
        }
    }

    async consume(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        const body = request.body as any;
        const normalizedData = {
            warehouse_id: body.warehouseId || body.warehouse_id,
            sku_id: body.skuId || body.sku_id,
            total_quantity: body.quantity || body.total_quantity
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            const allocations = await this.service.allocateInventory(
                tenantId,
                normalizedData.warehouse_id,
                normalizedData.sku_id,
                normalizedData.total_quantity
            );
            return reply.code(200).send({ allocations });
        } catch (error: any) {
            return reply.code(400).send({ 
                error: error.message,
                code: 'INVENTORY_ALLOCATION_FAILED'
            });
        }
    }

    async adjust(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || null;

        const body = request.body as any;
        const normalizedData = {
            batch_id: body.batchId || body.batch_id,
            adjustment_quantity: body.adjustmentQuantity || body.adjustment_quantity || body.quantity,
            reason: body.reason || 'Manual adjustment'
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            await this.service.adjustInventory(tenantId, userId, normalizedData);
            return reply.code(200).send({ status: 'success' });
        } catch (error: any) {
            return reply.code(400).send({ 
                error: error.message,
                code: 'INVENTORY_ADJUSTMENT_FAILED'
            });
        }
    }
}
