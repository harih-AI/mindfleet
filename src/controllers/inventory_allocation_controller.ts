import { FastifyRequest, FastifyReply } from 'fastify';
import { FifoAllocationService } from '../services/fifo_allocation_service';

export class InventoryAllocationController {
    constructor(private service: FifoAllocationService) {}

    /**
     * POST /dispatch_runs/:dispatch_run_id/allocate
     * Triggers the FIFO allocation for all demand in the run.
     */
    async allocate(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || null;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            const allocations = await this.service.allocateForRun(tenantId, dispatch_run_id, userId);
            return reply.code(200).send({
                dispatch_run_id,
                status: 'allocated',
                total_allocations: allocations.length,
                allocations
            });
        } catch (error: any) {
            return reply.code(400).send({
                error: error.message,
                code: 'INVENTORY_ALLOCATION_FAILED'
            });
        }
    }

    /**
     * GET /dispatch_runs/:dispatch_run_id/allocations
     */
    async list(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        try {
            const allocations = await this.service.getAllocations(tenantId, dispatch_run_id);
            return reply.code(200).send({ allocations });
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    }
}
