import { AIUsageRepository } from '../repositories/ai_usage_repository';

export interface ProviderPricing {
    prompt_token_price: number;
    completion_token_price: number;
}

export const PRICING_MAP: Record<string, ProviderPricing> = {
    'openai': { prompt_token_price: 0.00001, completion_token_price: 0.00003 },
    'mistral': { prompt_token_price: 0.000002, completion_token_price: 0.000006 },
    'anthropic': { prompt_token_price: 0.000015, completion_token_price: 0.000075 },
    'default': { prompt_token_price: 0.00001, completion_token_price: 0.00002 }
};

export class AICostMonitoringService {
    constructor(private readonly usageRepo: AIUsageRepository) {}

    /**
     * Calculates the estimated cost of an AI request based on token counts.
     */
    calculateCost(provider: string, promptTokens: number, completionTokens: number): { request_cost: number, provider_cost: number } {
        const pricing = PRICING_MAP[provider.toLowerCase()] || PRICING_MAP['default'];
        
        const cost = (promptTokens * pricing.prompt_token_price) + (completionTokens * pricing.completion_token_price);
        
        return {
            request_cost: cost,
            provider_cost: cost
        };
    }

    /**
     * Retrieves aggregated cost summary for a tenant.
     */
    async getTenantCostSummary(tenantId: string): Promise<{ tenant_id: string, total_cost: number, total_requests: number }> {
        const stats = await this.usageRepo.getTenantUsageStats(tenantId);
        
        return {
            tenant_id: tenantId,
            total_cost: stats.total_cost,
            total_requests: stats.requests
        };
    }

    /**
     * Exposes cost-related metrics for monitoring dashboards.
     */
    async getCostMetrics(tenantId: string): Promise<Record<string, any>> {
        const stats = await this.usageRepo.getTenantUsageStats(tenantId);
        
        return {
            ai_request_cost: stats.total_cost > 0 ? stats.total_cost / stats.requests : 0,
            ai_tenant_total_cost: stats.total_cost,
            ai_total_requests: stats.requests,
            currency: 'USD'
        };
    }
}
