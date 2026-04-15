import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchRunService } from '../services/dispatch_run_service';
import { z } from 'zod';

const createSchema = z.object({
    dispatch_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format')
});

export class DispatchRunController {
    constructor(private readonly dispatchRunService: DispatchRunService) { }

    async createDispatchRun(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const body = createSchema.parse(request.body);
            const run = await this.dispatchRunService.createDispatchRun(tenantId, userId, body.dispatch_date);
            return reply.code(201).send({ dispatch_run: run });
        } catch (error: any) {
            if (error instanceof z.ZodError) {
                return reply.code(400).send({ error: error.issues });
            }
            if (error.message === 'A dispatch run already exists for this date.') {
                return reply.code(409).send({ error: error.message });
            }
            return reply.code(400).send({ error: error.message });
        }
    }

    async listDispatchRuns(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant context' });
        }

        try {
            const runs = await this.dispatchRunService.listDispatchRuns(tenantId);
            return reply.code(200).send({ dispatch_runs: runs });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    async approve(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const run = await this.dispatchRunService.approveDispatchRun(tenantId, id, userId);
            return run;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    async cancel(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const run = await this.dispatchRunService.cancelDispatchRun(tenantId, id, userId);
            return run;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    async start(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const run = await this.dispatchRunService.startDispatchExecution(tenantId, id, userId);
            return run;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    async complete(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const run = await this.dispatchRunService.completeDispatchRun(tenantId, id, userId);
            return run;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
