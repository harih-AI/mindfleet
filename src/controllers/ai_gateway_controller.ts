import { FastifyRequest, FastifyReply } from 'fastify';
import { AIGatewayService } from '../services/ai_gateway_service';
import { AIIdempotencyOrchestrator } from '../services/ai_idempotency_orchestrator';

export class AIGatewayController {
    constructor(
        private service: AIGatewayService,
        private idempotencyOrchestrator: AIIdempotencyOrchestrator
    ) {}

    async chat(request: FastifyRequest, reply: FastifyReply) {
        // 1. Resolve Tenant Context & Headers
        const tenantContext = (request as any).tenantContext;
        const body = request.body as any;
        const idempotencyKey = request.headers['x-idempotency-key'] as string || body?.idempotency_key;

        // Use middleware-provided values prioritizing headers/body fallbacks
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] || body?.tenant_id;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] || body?.user_id;
        const userRole = tenantContext?.role || request.headers['x-user-role'] || body?.role;
        const conversationId = body?.conversation_id;

        if (!tenantId || !userId) {
            return reply.code(400).send({ error: 'Missing tenant context or user identification' });
        }

        if (!idempotencyKey) {
            return reply.code(400).send({ error: 'Missing required "X-Idempotency-Key" header or field.' });
        }

        try {
            // 2. Validate, De-duplicate, and Forward
            const response = await this.idempotencyOrchestrator.processWithIdempotency({
                tenant_id: tenantId as string,
                user_id: userId as string,
                role: userRole as string,
                message: body?.message,
                context: body?.context,
                idempotency_key: idempotencyKey,
                conversation_id: conversationId
            });

            return reply.code(200).send({
                success: true,
                data: response
            });
        } catch (error: any) {
            if (error.message.includes('Unauthorized role')) {
                return reply.code(403).send({ error: error.message });
            }
            if (error.message.includes('Idempotency Key Conflict')) {
                return reply.code(409).send({ error: error.message });
            }
            if (error.message.includes('already in progress')) {
                return reply.code(429).send({ error: error.message });
            }
            if (error.message.includes('missing "message"')) {
                return reply.code(400).send({ error: error.message });
            }
            
            return reply.code(500).send({ 
                error: 'Internal AI Gateway Error', 
                message: error.message 
            });
        }
    }
}
