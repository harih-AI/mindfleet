import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchExecutionService } from '../services/dispatch_execution_service';

export class DispatchExecutionController {
    constructor(private readonly executionService: DispatchExecutionService) {}

    async execute(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] as string;
        const { id, dispatch_run_id } = request.params as { id?: string; dispatch_run_id?: string };
        const runId = id || dispatch_run_id;

        if (!tenantId || !userId || !runId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const run = await this.executionService.executeDispatch(tenantId, userId, runId);
            
            return reply.code(200).send({
                dispatch_run_id: run.id,
                status: run.status,
                execution_started_at: run.execution_started_at
            });
        } catch (error: any) {
            if (error.message.includes('not found')) {
                return reply.code(404).send({ error: error.message });
            }
            if (error.message.includes('must be APPROVED') || error.message.includes('already executing')) {
                return reply.code(400).send({ error: error.message });
            }
            return reply.code(500).send({ error: error.message });
        }
    }

    async complete(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] as string;
        const { id, dispatch_run_id } = request.params as { id?: string; dispatch_run_id?: string };
        const runId = id || dispatch_run_id;

        if (!tenantId || !userId || !runId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const run = await this.executionService.completeDispatch(tenantId, userId, runId);
            
            return reply.code(200).send({
                dispatch_run_id: run.id,
                status: run.status,
                completed_at: run.completed_at
            });
        } catch (error: any) {
            if (error.message.includes('not found')) {
                return reply.code(404).send({ error: error.message });
            }
            if (error.message.includes('must be EXECUTING')) {
                return reply.code(400).send({ error: error.message });
            }
            return reply.code(500).send({ error: error.message });
        }
    }
}
