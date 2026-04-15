import { FastifyRequest, FastifyReply } from 'fastify';
import { AIAuditLoggingService } from '../services/ai_audit_logging_service';

export class AIAuditController {
    constructor(private auditService: AIAuditLoggingService) {}

    async getLogs(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant identification' });
        }

        try {
            const logs = await this.auditService.getTenantLogs(tenantId as string);
            return reply.code(200).send({
                tenant_id: tenantId,
                logs: logs.map(l => ({
                    id: l.id,
                    request_id: l.request_id,
                    model: l.model,
                    provider: l.provider,
                    prompt_text: l.prompt_text,
                    response_text: l.response_text,
                    metadata: l.request_metadata,
                    timestamp: l.created_at
                }))
            });
        } catch (error: any) {
            return reply.code(500).send({ 
                error: 'Failed to retrieve audit logs', 
                message: error.message 
            });
        }
    }
}
