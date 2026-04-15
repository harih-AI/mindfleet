import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { AICostMonitoringController } from '../controllers/ai_cost_monitoring_controller';
import { AICostMonitoringService } from '../services/ai_cost_monitoring_service';
import { AIUsageRepository } from '../repositories/ai_usage_repository';

export const aiCostMonitoringRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const usageRepo = new AIUsageRepository();
    const costService = new AICostMonitoringService(usageRepo);
    const controller = new AICostMonitoringController(costService);

    // AI Cost Monitoring Endpoints
    fastify.get('/ai/monitoring/costs', controller.getTenantCost.bind(controller));
    fastify.get('/ai/monitoring/metrics', controller.getMetrics.bind(controller));
    fastify.get('/ai/monitoring/costs/:tenantId', controller.getTenantCost.bind(controller)); // Admin bypass
};
