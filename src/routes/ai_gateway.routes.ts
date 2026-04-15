import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { AIGatewayController } from '../controllers/ai_gateway_controller';
import { AIGatewayService } from '../services/ai_gateway_service';
import { EventJournalService } from '../services/EventJournalService';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { AIOrchestratorService } from '../services/ai_orchestrator_service';
import { ModelRouterService } from '../services/model_router_service';
import { AIRetryPolicyService } from '../services/ai_retry_policy_service';
import { AIResponseNormalizerService } from '../services/ai_response_normalizer';
import { TokenMeteringService } from '../services/token_metering_service';
import { AICostMonitoringService } from '../services/ai_cost_monitoring_service';
import { AIRequestLoggingService } from '../services/ai_request_logging_service';
import { AIRequestLogRepository } from '../repositories/ai_request_log_repository';
import { AIPerformanceMonitoringService } from '../services/ai_performance_monitoring_service';
import { AIUsageRepository } from '../repositories/ai_usage_repository';
import { AIIdempotencyService } from '../services/ai_idempotency_service';
import { AIRequestRepository } from '../repositories/ai_request_repository';
import { AIIdempotencyOrchestrator } from '../services/ai_idempotency_orchestrator';
import { AIBudgetService } from '../services/ai_budget_service';
import { TenantPlanRepository } from '../repositories/tenant_plan_repository';
import { AIUsageLedgerService } from '../services/ai_usage_ledger_service';
import { AIUsageController } from '../controllers/ai_usage_controller';
import { PromptSafetyService } from '../services/prompt_safety_service';
import { PromptRegistryService } from '../services/prompt_registry_service';
import { PromptRegistryController } from '../controllers/prompt_registry_controller';
import { PromptRepository } from '../repositories/prompt_repository';
import { AIPromptLogsRepository } from '../repositories/ai_prompt_logs_repository';
import { AIAuditLoggingService } from '../services/ai_audit_logging_service';
import { AIAuditController } from '../controllers/ai_audit_controller';
import { ConversationRepository } from '../repositories/conversation_repository';
import { ConversationHistoryService } from '../services/conversation_history_service';
import { ConversationController } from '../controllers/conversation_controller';
import { ConversationRetrievalService } from '../services/conversation_retrieval_service';
import { ConversationRetrievalController } from '../controllers/conversation_retrieval_controller';
import { ContextWindowService } from '../services/context_window_service';
import { ResponseSafetyService } from '../services/response_safety_service';
import { AIAbuseDetectionService } from '../services/ai_abuse_detection_service';
import { ConversationCleanupService } from '../services/conversation_cleanup_service';
import { ConversationArchiveRepository } from '../repositories/conversation_archive_repository';

export const aiGatewayRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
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
    
    const requestLogRepo = new AIRequestLogRepository();
    const requestLogging = new AIRequestLoggingService(requestLogRepo);
    const performanceMonitoring = new AIPerformanceMonitoringService(eventJournalService);
    
    const gatewayService = new AIGatewayService(
        eventJournalService, 
        aiOrchestratorService, 
        budgetService, 
        safetyService,
        new ResponseSafetyService(eventJournalService),
        new AIAbuseDetectionService(eventJournalService),
        requestLogging,
        performanceMonitoring
    );
    
    const requestRepo = new AIRequestRepository();
    const idempotencyService = new AIIdempotencyService(requestRepo);
    const idempotencyOrchestrator = new AIIdempotencyOrchestrator(idempotencyService, gatewayService);

    const gatewayController = new AIGatewayController(gatewayService, idempotencyOrchestrator);

    const ledgerService = new AIUsageLedgerService(usageRepo);
    const usageController = new AIUsageController(ledgerService);

    fastify.post('/ai/chat', gatewayController.chat.bind(gatewayController));
    fastify.get('/ai/usage/ledger', usageController.getLedger.bind(usageController));
    fastify.get('/ai/usage/summary', usageController.getSummary.bind(usageController));

    const promptRepo = new PromptRepository();
    const promptService = new PromptRegistryService(promptRepo);
    const promptController = new PromptRegistryController(promptService);

    fastify.post('/ai/prompts', promptController.createPrompt.bind(promptController));
    fastify.get('/ai/prompts/:prompt_name', promptController.getPrompt.bind(promptController));
    fastify.get('/ai/prompts/:prompt_name/versions', promptController.getHistory.bind(promptController));

    const auditController = new AIAuditController(auditLoggingService);
    fastify.get('/ai/prompts/logs', auditController.getLogs.bind(auditController));

    const conversationService = new ConversationHistoryService(conversationRepo);
    const conversationController = new ConversationController(conversationService);
    const retrievalController = new ConversationRetrievalController(retrievalService);

    fastify.post('/ai/conversations/message', conversationController.addMessage.bind(conversationController));
    fastify.get('/ai/conversations/:conversation_id', retrievalController.getHistory.bind(retrievalController));

    // Admin Cleanup trigger
    fastify.post('/ai/admin/cleanup', async (request, reply) => {
        try {
            const body = request.body as any;
            const archiveRepo = new ConversationArchiveRepository();
            const cleanupService = new ConversationCleanupService(conversationRepo, archiveRepo);
            
            // Pass optional overrides from testing body
            const result = await cleanupService.executeCleanup(
                body?.archive_days, 
                body?.delete_days
            );

            return reply.code(200).send({
                success: true,
                message: 'Cleanup executed successfully',
                data: result
            });
        } catch (error: any) {
            console.error('[Cleanup Admin] Failed:', error);
            return reply.code(500).send({
                success: false,
                error: 'Cleanup execution failed',
                message: error.message
            });
        }
    });
};
