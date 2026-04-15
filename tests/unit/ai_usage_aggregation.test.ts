import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIUsageAggregationService } from '../../src/services/ai_usage_aggregation_service';

describe('AIUsageAggregationService', () => {
    const mockUsageRepo = {
        aggregateMonthlyUsage: vi.fn(),
    };
    const mockSummaryRepo = {
        upsert: vi.fn(),
    };
    let service: AIUsageAggregationService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIUsageAggregationService(mockUsageRepo as any, mockSummaryRepo as any);
    });

    it('should aggregate usage and upsert into the summary table', async () => {
        const mockMonthlyData = [
            {
                tenant_id: 't-1',
                usage_month: '2026-03-01',
                total_requests: 10,
                prompt_tokens: 100,
                completion_tokens: 200,
                total_tokens: 300
            },
            {
                tenant_id: 't-2',
                usage_month: '2026-03-01',
                total_requests: 5,
                prompt_tokens: 50,
                completion_tokens: 100,
                total_tokens: 150
            }
        ];
        mockUsageRepo.aggregateMonthlyUsage.mockResolvedValue(mockMonthlyData);

        await service.runAggregation();

        expect(mockUsageRepo.aggregateMonthlyUsage).toHaveBeenCalledTimes(1);
        expect(mockSummaryRepo.upsert).toHaveBeenCalledTimes(2);
        expect(mockSummaryRepo.upsert).toHaveBeenCalledWith({
            tenant_id: 't-1',
            usage_month: '2026-03-01',
            total_requests: 10,
            prompt_tokens: 100,
            completion_tokens: 200,
            total_tokens: 300
        });
        expect(mockSummaryRepo.upsert).toHaveBeenCalledWith({
            tenant_id: 't-2',
            usage_month: '2026-03-01',
            total_requests: 5,
            prompt_tokens: 50,
            completion_tokens: 100,
            total_tokens: 150
        });
    });

    it('should handle empty usage data gracefully', async () => {
        mockUsageRepo.aggregateMonthlyUsage.mockResolvedValue([]);
        await service.runAggregation();
        expect(mockSummaryRepo.upsert).not.toHaveBeenCalled();
    });
});
