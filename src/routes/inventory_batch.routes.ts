import { FastifyInstance } from 'fastify';
import { InventoryBatchController } from '../controllers/inventory_batch_controller.js';
import { InventoryBatchService } from '../services/inventory_batch_service.js';
import { InventoryBatchRepository } from '../repositories/InventoryBatchRepository.js';
import { InventoryEventLogger } from '../services/inventory_event_logger.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { SkuRepository } from '../repositories/SkuRepository.js';
import { requireRole } from '../middleware/authGuard.js';
import { z } from 'zod';

export async function inventoryBatchRoutes(fastify: FastifyInstance) {
    const repo = new InventoryBatchRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventLogger = new InventoryEventLogger(eventJournalRepo);
    const service = new InventoryBatchService(repo, eventLogger);
    const controller = new InventoryBatchController(service);
    const skuRepo = new SkuRepository();

    // Apply Admin/Manager role guard
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));

    fastify.get('/inventory', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const data = await service.listInventory(tenantId);
            return { data };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    // Mirror for frontend compatibility
    fastify.get('/inventory/batches', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const data = await service.listInventory(tenantId);
            return { data };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    fastify.get('/inventory/skus', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const skus = await skuRepo.findByTenantId(tenantId);
            return { data: skus };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    fastify.post('/inventory/batches', controller.create.bind(controller));
    fastify.post('/inventory/consume', controller.consume.bind(controller));
    fastify.post('/inventory/adjust', controller.adjust.bind(controller));

    fastify.put('/inventory/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = request.params as { id: string };
        try {
            const body = request.body as any;
            const updated = await service.updateBatch(tenantId, id, body);
            return updated;
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    fastify.delete('/inventory/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = request.params as { id: string };
        try {
            await service.deleteBatch(tenantId, id);
            return reply.code(204).send();
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });
}
