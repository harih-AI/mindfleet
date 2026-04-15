import { FastifyRequest, FastifyReply } from 'fastify';
import { AIUsageLedgerService } from '../services/ai_usage_ledger_service';

export class AIUsageController {
    constructor(private ledgerService: AIUsageLedgerService) {}

    async getLedger(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant identification' });
        }

        try {
            const records = await this.ledgerService.getLedger(tenantId as string);
            return reply.code(200).send({
                tenant_id: tenantId,
                records: records.map(r => ({
                    id: r.id,
                    model: r.model,
                    provider: r.provider,
                    tokens_used: r.total_tokens,
                    timestamp: r.created_at,
                    request_id: r.request_id
                }))
            });
        } catch (error: any) {
            return reply.code(500).send({ error: 'Failed to retrieve usage ledger', message: error.message });
        }
    }

    async getSummary(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant identification' });
        }

        try {
            const summary = await this.ledgerService.getUsageSummary(tenantId as string);
            return reply.code(200).send({
                tenant_id: tenantId,
                summary
            });
        } catch (error: any) {
            return reply.code(500).send({ error: 'Failed to retrieve usage summary', message: error.message });
        }
    }
}
