import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIBudgetService } from '../../src/services/ai_budget_service';

describe('AIBudgetService', () => {
    const mockPlanRepo = {
        findByTenantId: vi.fn()
    };
    const mockUsageRepo = {
        getMonthlyUsageStats: vi.fn()
    };
    let service: AIBudgetService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIBudgetService(mockPlanRepo as any, mockUsageRepo as any);
    });

    it('should allow request if usage is within monthly limit', async () => {
        mockPlanRepo.findByTenantId.mockResolvedValue({
            monthly_token_limit: 1000
        });
        mockUsageRepo.getMonthlyUsageStats.mockResolvedValue(500);

        await expect(service.validateBudget('t-1')).resolves.not.toThrow();
    });

    it('should reject request if monthly budget is exceeded', async () => {
        mockPlanRepo.findByTenantId.mockResolvedValue({
            monthly_token_limit: 1000
        });
        mockUsageRepo.getMonthlyUsageStats.mockResolvedValue(1001);

        await expect(service.validateBudget('t-1'))
            .rejects.toThrow(/Monthly token budget of 1000 exceeded/);
    });

    it('should use default Starter limits if no plan record exists', async () => {
        mockPlanRepo.findByTenantId.mockResolvedValue(null);
        mockUsageRepo.getMonthlyUsageStats.mockResolvedValue(100001); // Starter default is 100k

        await expect(service.validateBudget('t-1'))
            .rejects.toThrow(/Monthly token limit exceeded for Starter plan/);
    });

    it('should allow Starter if under 100k', async () => {
        mockPlanRepo.findByTenantId.mockResolvedValue(null);
        mockUsageRepo.getMonthlyUsageStats.mockResolvedValue(50000);

        await expect(service.validateBudget('t-1')).resolves.not.toThrow();
    });
});
