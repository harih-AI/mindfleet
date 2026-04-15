import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { OperationalRecommendationController } from '../controllers/operational_recommendation_controller';
import { OperationalRecommendationService } from '../services/operational_recommendation_service';
import { OperationalMetricsRepository } from '../repositories/operational_metrics_repository';
import { AIGatewayService } from '../services/ai_gateway_service';
import { EventJournalService } from '../services/EventJournalService';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { AIOrchestratorService } from '../services/ai_orchestrator_service';
import { ModelRouterService } from '../services/model_router_service';
import { AIRetryPolicyService } from '../services/ai_retry_policy_service';
import { AIResponseNormalizerService } from '../services/ai_response_normalizer';
import { TokenMeteringService } from '../services/token_metering_service';
import { AICostMonitoringService } from '../services/ai_cost_monitoring_service';
import { AIUsageRepository } from '../repositories/ai_usage_repository';
import { AIPromptLogsRepository } from '../repositories/ai_prompt_logs_repository';
import { AIAuditLoggingService } from '../services/ai_audit_logging_service';
import { ConversationRepository } from '../repositories/conversation_repository';
import { ConversationRetrievalService } from '../services/conversation_retrieval_service';
import { ContextWindowService } from '../services/context_window_service';
import { TenantPlanRepository } from '../repositories/tenant_plan_repository';
import { AIBudgetService } from '../services/ai_budget_service';
import { PromptSafetyService } from '../services/prompt_safety_service';
import { ResponseSafetyService } from '../services/response_safety_service';
import { AIAbuseDetectionService } from '../services/ai_abuse_detection_service';
import { AIRequestLoggingService } from '../services/ai_request_logging_service';
import { AIRequestLogRepository } from '../repositories/ai_request_log_repository';
import { AIPerformanceMonitoringService } from '../services/ai_performance_monitoring_service';

export const operationalRecommendationRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    // 1. Instantiate AI Gateway Dependencies
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const modelRouterService = new ModelRouterService();
    const responseNormalizer = new AIResponseNormalizerService();
    const usageRepo = new AIUsageRepository();
    const costService = new AICostMonitoringService(usageRepo);
    const tokenMeter = new TokenMeteringService(usageRepo, costService);
    const auditLogsRepo = new AIPromptLogsRepository();
    const auditLoggingService = new AIAuditLoggingService(auditLogsRepo);
    
    const conversationRepo = new ConversationRepository();
    const retrievalService = new ConversationRetrievalService(conversationRepo);
    const contextManager = new ContextWindowService();
    const retryPolicy = new AIRetryPolicyService(eventJournalService);

    const aiOrchestratorService = new AIOrchestratorService(
        modelRouterService, 
        responseNormalizer, 
        tokenMeter, 
        auditLoggingService,
        retrievalService,
        contextManager,
        retryPolicy
    );
    
    const planRepo = new TenantPlanRepository();
    const budgetService = new AIBudgetService(planRepo, usageRepo);
    const safetyService = new PromptSafetyService(eventJournalService);
    
    const gatewayService = new AIGatewayService(
        eventJournalService, 
        aiOrchestratorService, 
        budgetService, 
        safetyService,
        new ResponseSafetyService(eventJournalService),
        new AIAbuseDetectionService(eventJournalService),
        new AIRequestLoggingService(new AIRequestLogRepository()),
        new AIPerformanceMonitoringService(eventJournalService)
    );

    // 2. Instantiate Recommendation Dependencies
    const metricsRepo = new OperationalMetricsRepository();
    const recommendationService = new OperationalRecommendationService(gatewayService);
    const recommendationController = new OperationalRecommendationController(recommendationService, metricsRepo);

    // 3. Register Routes
    fastify.post('/ai/operational/recommendations', recommendationController.getRecommendations.bind(recommendationController));
};
