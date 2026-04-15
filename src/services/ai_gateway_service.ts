import { EventJournalService } from './EventJournalService';
import { AIOrchestratorService, NormalizedAIRequest } from './ai_orchestrator_service';
import { AIBudgetService } from './ai_budget_service';
import { PromptSafetyService } from './prompt_safety_service';
import { ResponseSafetyService } from './response_safety_service';
import { AIAbuseDetectionService } from './ai_abuse_detection_service';
import { AIRequestLoggingService } from './ai_request_logging_service';
import { AIPerformanceMonitoringService } from './ai_performance_monitoring_service';
import { v4 as uuidv4 } from 'uuid';
import { EventType, EventCategory, EntityType } from '../constants/events';

export class AIGatewayService {
    private readonly ALLOWED_ROLES = ['OWNER', 'ADMIN', 'MANAGER'];

    constructor(
        private eventJournal: EventJournalService,
        private aiOrchestrator: AIOrchestratorService,
        private budgetService: AIBudgetService,
        private safetyService: PromptSafetyService,
        private responseSafety: ResponseSafetyService,
        private abuseDetection: AIAbuseDetectionService,
        private requestLogging: AIRequestLoggingService,
        private performanceMonitoring: AIPerformanceMonitoringService
    ) {}

    async processAIRequest(params: {
        tenant_id: string;
        user_id: string;
        role: string;
        message: string;
        context?: Record<string, any>;
        conversation_id?: string;
    }): Promise<any> {
        // 1. Role Validation
        if (!params.role || !this.ALLOWED_ROLES.includes(params.role.toUpperCase())) {
            throw new Error(`Unauthorized role for AI access: ${params.role || 'none'}`);
        }

        // 1.5 Budget Validation
        await this.budgetService.validateBudget(params.tenant_id);

        // 1.6 Abuse Detection
        const abuseResult = await this.abuseDetection.checkAbuse(params.tenant_id, params.user_id);
        if (abuseResult.isAbusive) {
            throw new Error(`rate_limit_exceeded: ${abuseResult.reason}`);
        }

        if (!params.message || (typeof params.message === 'string' && params.message.trim() === '')) {
            throw new Error('AI request payload missing "message"');
        }

        // 1.7 Prompt Safety Validation
        const safetyResult = await this.safetyService.validatePrompt({
            tenant_id: params.tenant_id,
            user_id: params.user_id,
            prompt: params.message
        });

        if (!safetyResult.isValid) {
            throw new Error(`prompt_policy_violation: ${safetyResult.reason}`);
        }

        // 2. Request Normalization
        const requestId = uuidv4();
        const normalizedRequest: NormalizedAIRequest = {
            tenant_id: params.tenant_id,
            user_id: params.user_id,
            request_id: requestId,
            prompt: params.message,
            module_context: params.context?.module || 'general',
            conversation_id: params.conversation_id,
            timestamp: new Date().toISOString()
        };

        // 3. Forward to AI Orchestration
        const startTime = Date.now();
        let orchestrationResponse;
        let finalStatus = 'success';

        try {
            orchestrationResponse = await this.aiOrchestrator.handleRequest(normalizedRequest);

            // 3.5 Response Safety Validation
            const safetyValidation = await this.responseSafety.validateResponse(
                params.tenant_id,
                params.user_id,
                orchestrationResponse
            );

            if (!safetyValidation.isValid) {
                orchestrationResponse = {
                    ...orchestrationResponse,
                    status: 'filtered',
                    response: safetyValidation.filteredResponse || 'Response content removed due to safety policy'
                };
                finalStatus = 'filtered';
            }
        } catch (error: any) {
            finalStatus = 'error';
            const duration = Date.now() - startTime;
            
            // Performance & Logging for errors
            await Promise.all([
                this.performanceMonitoring.trackPerformance({
                    tenant_id: params.tenant_id,
                    provider: 'unknown',
                    model: 'unknown',
                    latency_ms: duration,
                    status: 'error',
                    error_message: error.message
                }),
                this.requestLogging.logAIRequest({
                    tenant_id: params.tenant_id,
                    user_id: params.user_id,
                    request_id: requestId,
                    prompt: params.message,
                    latency_ms: duration,
                    status: 'error'
                })
            ]);
            throw error;
        }

        const duration = Date.now() - startTime;

        // 4. Performance & Logging
        await Promise.all([
            this.performanceMonitoring.trackPerformance({
                tenant_id: params.tenant_id,
                provider: orchestrationResponse.provider,
                model: orchestrationResponse.model,
                latency_ms: duration,
                status: finalStatus as any
            }),
            this.requestLogging.logAIRequest({
                tenant_id: params.tenant_id,
                user_id: params.user_id,
                request_id: orchestrationResponse.request_id,
                prompt: params.message,
                response: orchestrationResponse,
                latency_ms: duration,
                status: finalStatus
            })
        ]);

        // 5. Log Business Event
        try {
            await this.eventJournal.logEvent({
                tenant_id: params.tenant_id,
                user_id: params.user_id,
                event_type: EventType.AIRequestReceived,
                event_category: EventCategory.AIGateway,
                entity_type: EntityType.AIRequest,
                entity_id: requestId,
                metadata: {
                    module: normalizedRequest.module_context,
                    request_id: requestId,
                    tenant_id: params.tenant_id,
                    prompt_length: params.message.length,
                    latency_ms: duration,
                    status: finalStatus
                }
            });
        } catch (error) {
            console.error('Failed to log AIRequestReceived event:', error);
        }

        return orchestrationResponse;
    }
}
