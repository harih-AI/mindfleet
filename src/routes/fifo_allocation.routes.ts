import { FastifyInstance } from 'fastify';
import { InventoryAllocationController } from '../controllers/inventory_allocation_controller';
import { FifoAllocationService } from '../services/fifo_allocation_service';
import { InventoryAllocationRepository } from '../repositories/InventoryAllocationRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { InventoryEventLogger } from '../services/inventory_event_logger';
import { requireRole } from '../middleware/authGuard';

export async function fifoAllocationRoutes(fastify: FastifyInstance) {
    const allocationRepo = new InventoryAllocationRepository();
    const lineItemRepo = new DispatchLineItemRepository();
    const eventRepo = new EventJournalRepository();
    const eventLogger = new InventoryEventLogger(eventRepo);
    const service = new FifoAllocationService(allocationRepo, lineItemRepo, eventLogger);
    const controller = new InventoryAllocationController(service);

    // Endpoint to trigger allocation for a specific run
    fastify.post(
        '/dispatch_runs/:dispatch_run_id/allocate',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        controller.allocate.bind(controller)
    );
    
    // Endpoint to view allocations for a run
    fastify.get(
        '/dispatch_runs/:dispatch_run_id/allocations',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        controller.list.bind(controller)
    );
}
