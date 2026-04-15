import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchExplanationService, DispatchExplanationRequest } from '../services/dispatch_explanation_service';

export class DispatchExplanationController {
    constructor(private explanationService: DispatchExplanationService) {}

    async explain(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
        const userId = tenantContext?.user_id || request.headers['x-user-id'];
        const role = tenantContext?.role || request.headers['x-user-role'] || 'MANAGER';

        const body = request.body as DispatchExplanationRequest;

        if (!tenantId || !userId) {
            return reply.code(400).send({ error: 'Missing tenant or user identification' });
        }

        if (!body.dispatch_run_id) {
            return reply.code(400).send({ error: 'Missing required field: dispatch_run_id' });
        }

        try {
            const result = await this.explanationService.generateExplanation(
                tenantId as string,
                userId as string,
                role as string,
                body
            );

            return reply.code(200).send(result);
        } catch (error: any) {
            console.error('[Dispatch Explanation] Failed:', error);
            
            if (error.message.includes('invalid_dispatch_run_id')) {
                return reply.code(404).send({ error: error.message });
            }

            if (error.message.includes('ai_budget_exceeded') || error.message.includes('prompt_policy_violation')) {
                return reply.code(403).send({ error: error.message });
            }

            return reply.code(500).send({
                error: 'Failed to generate dispatch explanation',
                message: error.message
            });
        }
    }
}
