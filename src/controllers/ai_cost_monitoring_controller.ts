import { FastifyRequest, FastifyReply } from 'fastify';
import { AICostMonitoringService } from '../services/ai_cost_monitoring_service';

export class AICostMonitoringController {
    constructor(private readonly costService: AICostMonitoringService) {}

    async getTenantCost(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = (request as any).tenantContext?.tenant_id || (request.params as any).tenantId;
        
        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant orientation' });
        }

        try {
            const summary = await this.costService.getTenantCostSummary(tenantId);
            return reply.code(200).send(summary);
        } catch (error: any) {
            return reply.code(500).send({ error: 'Failed to retrieve cost summary', message: error.message });
        }
    }

    async getMetrics(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = (request as any).tenantContext?.tenant_id || (request.params as any).tenantId;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant orientation' });
        }

        try {
            const metrics = await this.costService.getCostMetrics(tenantId);
            return reply.code(200).send(metrics);
        } catch (error: any) {
            return reply.code(500).send({ error: 'Failed to retrieve cost metrics', message: error.message });
        }
    }
}
