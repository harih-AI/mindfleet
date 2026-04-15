import { FastifyRequest, FastifyReply } from 'fastify';
import { OperationalAnomalyService, OperationalMetrics } from '../services/operational_anomaly_service';
import { OperationalMetricsRepository } from '../repositories/operational_metrics_repository';

export class OperationalAnomalyController {
    constructor(
        private anomalyService: OperationalAnomalyService,
        private metricsRepo: OperationalMetricsRepository
    ) {}

    async detect(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
        const userId = tenantContext?.user_id || request.headers['x-user-id'];
        const role = tenantContext?.role || request.headers['x-user-role'] || 'MANAGER';

        if (!tenantId || !userId) {
            return reply.code(400).send({ error: 'Missing tenant or user identification' });
        }

        try {
            let metrics: OperationalMetrics;
            
            // If body is provided, use manual metrics (Postman testing mode)
            if (request.body && Object.keys(request.body).length > 0) {
                metrics = request.body as OperationalMetrics;
                if (!metrics.timestamp) metrics.timestamp = new Date().toISOString();
            } else {
                // Otherwise, aggregate from repository
                const today = new Date().toISOString().split('T')[0];
                metrics = await this.metricsRepo.getDailyMetrics(tenantId as string, today);
            }

            const result = await this.anomalyService.detectAnomalies(
                tenantId as string,
                userId as string,
                role as string,
                metrics
            );

            return reply.code(200).send({
                metrics,
                analysis: result
            });
        } catch (error: any) {
            console.error('[Anomaly Detection] Failed:', error);

            if (error.message.includes('ai_budget_exceeded') || error.message.includes('prompt_policy_violation')) {
                return reply.code(403).send({ error: error.message });
            }

            return reply.code(500).send({
                error: 'Failed to perform anomaly detection',
                message: error.message
            });
        }
    }
}
