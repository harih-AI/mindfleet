import { AIRequestLogRepository } from '../repositories/ai_request_log_repository';
import { NormalizedAIResponse } from '../schemas/ai_response_schema';

export class AIRequestLoggingService {
    constructor(private readonly repository: AIRequestLogRepository) {}

    /**
     * Captures a log of the AI request and result.
     */
    async logAIRequest(params: {
        tenant_id: string;
        user_id: string;
        request_id: string;
        prompt: string;
        response?: NormalizedAIResponse;
        latency_ms: number;
        status: string;
    }): Promise<void> {
        try {
            const promptTokens = params.response?.tokens_used?.prompt_tokens || 0;
            const completionTokens = params.response?.tokens_used?.completion_tokens || 0;
            const totalTokens = promptTokens + completionTokens;

            await this.repository.create({
                tenant_id: params.tenant_id,
                user_id: params.user_id,
                request_id: params.request_id,
                prompt: params.prompt,
                response: params.response?.response,
                model: params.response?.model || 'unknown',
                provider: params.response?.provider || 'unknown',
                prompt_tokens: promptTokens,
                completion_tokens: completionTokens,
                total_tokens: totalTokens,
                latency_ms: params.latency_ms,
                status: params.status
            });
        } catch (error: any) {
            console.error(`[AI Request Logging] Failed to persist log for request ${params.request_id}: ${error.message}`);
        }
    }

    /**
     * Retrieves logs for audit and monitoring.
     */
    async getTenantLogs(tenantId: string) {
        return this.repository.findByTenant(tenantId);
    }
}
