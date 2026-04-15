import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { DispatchExplanationController } from '../controllers/dispatch_explanation_controller.js';
import { DispatchExplanationService } from '../services/dispatch_explanation_service.js';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository.js';
import { AIGatewayService } from '../services/ai_gateway_service.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { AIOrchestratorService } from '../services/ai_orchestrator_service.js';
import { ModelRouterService } from '../services/model_router_service.js';
import { AIRetryPolicyService } from '../services/ai_retry_policy_service.js';
import { AIResponseNormalizerService } from '../services/ai_response_normalizer.js';
import { TokenMeteringService } from '../services/token_metering_service.js';
import { AICostMonitoringService } from '../services/ai_cost_monitoring_service.js';
import { AIUsageRepository } from '../repositories/ai_usage_repository.js';
import { AIAuditLoggingService } from '../services/ai_audit_logging_service.js';
import { AIPromptLogsRepository } from '../repositories/ai_prompt_logs_repository.js';
import { ConversationRepository } from '../repositories/conversation_repository.js';
import { ConversationRetrievalService } from '../services/conversation_retrieval_service.js';
import { ContextWindowService } from '../services/context_window_service.js';
import { TenantPlanRepository } from '../repositories/tenant_plan_repository.js';
import { AIBudgetService } from '../services/ai_budget_service.js';
import { PromptSafetyService } from '../services/prompt_safety_service.js';
import { ResponseSafetyService } from '../services/response_safety_service.js';
import { AIAbuseDetectionService } from '../services/ai_abuse_detection_service.js';
import { AIRequestLoggingService } from '../services/ai_request_logging_service.js';
import { AIRequestLogRepository } from '../repositories/ai_request_log_repository.js';
import { AIPerformanceMonitoringService } from '../services/ai_performance_monitoring_service.js';

export const dispatchExplanationRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    // 1. Instantiate AI Gateway Dependencies (replicated from ai_gateway.routes.ts)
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

    // 2. Instantiate Dispatch Explanation Dependencies
    const dispatchRepo = new DispatchRunRepository();
    const explanationService = new DispatchExplanationService(dispatchRepo, gatewayService);
    const explanationController = new DispatchExplanationController(explanationService);

    // 3. Register Routes
    fastify.post('/ai/dispatch/explain', explanationController.explain.bind(explanationController));
};
