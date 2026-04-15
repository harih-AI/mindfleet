import { ModelRouterService } from './model_router_service';
import { AIProviderOptions } from './ai_adapters/ai_provider_port';
import { AIResponseNormalizerService } from './ai_response_normalizer';
import { TokenMeteringService } from './token_metering_service';
import { AIAuditLoggingService } from './ai_audit_logging_service';
import { ConversationRetrievalService, AIThreadMessage } from './conversation_retrieval_service';
import { ContextWindowService } from './context_window_service';
import { NormalizedAIResponse } from '../schemas/ai_response_schema';
import { AIRetryPolicyService } from './ai_retry_policy_service';

export interface NormalizedAIRequest {
    tenant_id: string;
    user_id: string;
    request_id: string;
    prompt: string;
    module_context: string;
    timestamp: string;
    conversation_id?: string;
}

export class AIOrchestratorService {
    constructor(
        private modelRouter: ModelRouterService,
        private responseNormalizer: AIResponseNormalizerService,
        private tokenMetering: TokenMeteringService,
        private auditLogging: AIAuditLoggingService,
        private conversationRetrieval: ConversationRetrievalService,
        private contextManager: ContextWindowService,
        private retryPolicy: AIRetryPolicyService
    ) {}

    async handleRequest(request: NormalizedAIRequest): Promise<NormalizedAIResponse> {
        console.log(`[AI Orchestrator] Routing request ${request.request_id} for tenant ${request.tenant_id} (Module: ${request.module_context})`);
        
        let finalPrompt = request.prompt;
        let messages: AIThreadMessage[] = [];

        // 1. Fetch History if conversation_id is present
        if (request.conversation_id) {
            try {
                messages = await this.conversationRetrieval.getAIThread(request.conversation_id, request.tenant_id);
            } catch (e: any) {
                if (e.message !== 'conversation_not_found') throw e;
            }
        }

        // 2. Append current user message if not already in history
        messages.push({ role: 'user', content: request.prompt });

        // 3. Context Window Management (Trimming)
        const managedMessages = this.contextManager.manageContext(messages, 'mistral-large');

        // 4. Transform managed history back to final prompt
        finalPrompt = managedMessages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');

        const options: AIProviderOptions = {
            tenant_id: request.tenant_id,
            user_id: request.user_id,
            request_id: request.request_id,
            module_context: request.module_context
        };

        // 5. Execute with Retry/Timeout Policy
        const routingResult = await this.retryPolicy.executeWithRetry(
            () => this.modelRouter.routeRequest(finalPrompt, options),
            {
                tenant_id: request.tenant_id,
                user_id: request.user_id,
                request_id: request.request_id,
                module: request.module_context
            }
        );

        // Normalize response
        const normalizedResponse = this.responseNormalizer.normalize(
            routingResult.provider,
            routingResult.model,
            request.request_id,
            routingResult.raw_payload
        );

        // Record Tokens Non-Blocking
        await this.tokenMetering.recordUsage(request.tenant_id, request.user_id, normalizedResponse);

        // Record Audit Log Non-Blocking
        this.auditLogging.recordInteraction({
            tenant_id: request.tenant_id,
            user_id: request.user_id,
            request_id: request.request_id,
            model: routingResult.model,
            provider: routingResult.provider,
            prompt: request.prompt,
            response: normalizedResponse.response,
            metadata: {
                module: request.module_context,
                tokens_used: normalizedResponse.tokens_used
            }
        }).catch(err => console.error('[AI Orchestrator] Audit logging failed:', err));

        return normalizedResponse;
    }
}
