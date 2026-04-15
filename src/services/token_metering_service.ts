import { AIUsageRepository } from '../repositories/ai_usage_repository';
import { AICostMonitoringService } from './ai_cost_monitoring_service';
import { NormalizedAIResponse } from '../schemas/ai_response_schema';

export class TokenMeteringService {
    constructor(
        private readonly repository: AIUsageRepository,
        private readonly costService: AICostMonitoringService
    ) {}

    /**
     * Extracts tokens from the normalized response and records them for billing.
     */
    async recordUsage(
        tenantId: string, 
        userId: string, 
        response: NormalizedAIResponse
    ): Promise<void> {

        if (!tenantId || !userId) {
            throw new Error('Metering failure: Missing tenant or user context.');
        }

        const promptTokens = response.tokens_used?.prompt_tokens || 0;
        const completionTokens = response.tokens_used?.completion_tokens || 0;
        const totalTokens = promptTokens + completionTokens;

        // Calculate Cost
        const { request_cost, provider_cost } = this.costService.calculateCost(
            response.provider || 'default',
            promptTokens,
            completionTokens
        );

        try {
            await this.repository.recordUsage({
                tenant_id: tenantId,
                user_id: userId,
                request_id: response.request_id,
                model: response.model,
                provider: response.provider,
                prompt_tokens: promptTokens,
                completion_tokens: completionTokens,
                total_tokens: totalTokens,
                request_cost: request_cost,
                provider_cost: provider_cost,
                billing_timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            // Log error but don't fail the AI request execution path (non-blocking metering approach)
            console.error(`[Token Metering] Failed to persist usage for request ${response.request_id}: ${error.message}`);
        }
    }

    /**
     * Retrieves aggregated usage statistics for a given tenant.
     */
    async getTenantUsage(tenantId: string): Promise<{ tenant_id: string, total_tokens: number, requests: number }> {
        if (!tenantId) {
            throw new Error('Metering failure: Missing tenant context.');
        }

        const stats = await this.repository.getTenantUsageStats(tenantId);

        return {
            tenant_id: tenantId,
            total_tokens: stats.total_tokens,
            requests: stats.requests
        };
    }
}
