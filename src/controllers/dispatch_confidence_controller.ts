import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchConfidenceService } from '../services/dispatch_confidence_service';

export class DispatchConfidenceController {
    constructor(private confidenceService: DispatchConfidenceService) {}

    async computeScore(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const { dispatch_run_id } = request.body as { dispatch_run_id: string };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!dispatch_run_id) {
            return reply.code(400).send({ error: 'dispatch_run_id is required' });
        }

        try {
            const result = await this.confidenceService.computeConfidence(tenantId, dispatch_run_id);
            return reply.code(200).send(result);
        } catch (error: any) {
            const statusCode = error.message.includes('not found') ? 404 : 500;
            return reply.code(statusCode).send({ error: error.message });
        }
    }
}
