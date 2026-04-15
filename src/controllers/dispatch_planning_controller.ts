import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchPlanningService } from '../services/dispatch_planning_service';

export class DispatchPlanningController {
    constructor(private readonly planningService: DispatchPlanningService) {}

    async plan(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id as string;
        
        const { id, dispatch_run_id } = request.params as { id?: string; dispatch_run_id?: string };
        const runId = id || dispatch_run_id;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!runId) {
            return reply.code(400).send({ error: 'dispatch_run_id or id is required' });
        }

        try {
            const result = await this.planningService.planDispatch(tenantId, runId, userId);
            return reply.code(200).send(result);
        } catch (error: any) {
            const statusCode = error.message.includes('not found') ? 404 : 400;
            return reply.code(statusCode).send({ 
                error: error.message,
                code: 'PLANNING_FAILED'
            });
        }
    }
}
