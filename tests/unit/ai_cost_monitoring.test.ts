import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AICostMonitoringService, PRICING_MAP } from '../../src/services/ai_cost_monitoring_service';

describe('AICostMonitoringService', () => {
    const mockUsageRepo = {
        getTenantUsageStats: vi.fn()
    };
    
    let service: AICostMonitoringService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AICostMonitoringService(mockUsageRepo as any);
    });

    describe('calculateCost', () => {
        it('should calculate cost correctly for OpenAI', () => {
            const promptTokens = 1000;
            const completionTokens = 500;
            const pricing = PRICING_MAP['openai'];
            
            const expectedCost = (promptTokens * pricing.prompt_token_price) + (completionTokens * pricing.completion_token_price);
            const result = service.calculateCost('openai', promptTokens, completionTokens);
            
            expect(result.request_cost).toBe(expectedCost);
            expect(result.provider_cost).toBe(expectedCost);
        });

        it('should use default pricing for unknown providers', () => {
            const result = service.calculateCost('unknown-ai', 100, 100);
            const pricing = PRICING_MAP['default'];
            const expected = (100 * pricing.prompt_token_price) + (100 * pricing.completion_token_price);
            expect(result.request_cost).toBe(expected);
        });
    });

    describe('getTenantCostSummary', () => {
        it('should return aggregated cost from repository', async () => {
            mockUsageRepo.getTenantUsageStats.mockResolvedValue({
                total_tokens: 5000,
                requests: 10,
                total_cost: 0.15
            });

            const result = await service.getTenantCostSummary('tenant-1');
            expect(result.total_cost).toBe(0.15);
            expect(result.total_requests).toBe(10);
            expect(result.tenant_id).toBe('tenant-1');
        });
    });

    describe('getCostMetrics', () => {
        it('should return metrics formatted for monitoring', async () => {
            mockUsageRepo.getTenantUsageStats.mockResolvedValue({
                total_tokens: 1000,
                requests: 2,
                total_cost: 0.04
            });

            const result = await service.getCostMetrics('tenant-1');
            expect(result.ai_request_cost).toBe(0.02); // 0.04 / 2
            expect(result.ai_tenant_total_cost).toBe(0.04);
            expect(result.ai_total_requests).toBe(2);
        });

        it('should handle zero requests in metrics safely', async () => {
            mockUsageRepo.getTenantUsageStats.mockResolvedValue({
                total_tokens: 0,
                requests: 0,
                total_cost: 0
            });

            const result = await service.getCostMetrics('tenant-1');
            expect(result.ai_request_cost).toBe(0);
        });
    });
});
