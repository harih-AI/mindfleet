import { TenantPlanRepository } from '../repositories/tenant_plan_repository';
import { AIUsageRepository } from '../repositories/ai_usage_repository';

export class AIBudgetService {
    constructor(
        private planRepo: TenantPlanRepository,
        private usageRepo: AIUsageRepository
    ) {}

    /**
     * Checks if a tenant has enough budget to perform an AI request.
     * Throws an error if the budget is exceeded.
     */
    async validateBudget(tenantId: string): Promise<void> {
        // 1. Fetch Plan Limits
        const plan = await this.planRepo.findByTenantId(tenantId);
        
        if (!plan) {
            // Default to Starter limits if no plan record found
            const defaultMonthlyLimit = 100000;
            const currentUsage = await this.usageRepo.getMonthlyUsageStats(tenantId);
            
            if (currentUsage >= defaultMonthlyLimit) {
                throw new Error('ai_budget_exceeded: Monthly token limit exceeded for Starter plan.');
            }
            return;
        }

        // 2. Fetch Aggregated Usage for current month
        const monthlyUsage = await this.usageRepo.getMonthlyUsageStats(tenantId);

        // 3. Logic: Check if usage exceeds limit
        if (monthlyUsage >= plan.monthly_token_limit) {
            throw new Error(`ai_budget_exceeded: Monthly token budget of ${plan.monthly_token_limit} exceeded.`);
        }

        // Potential for Daily Check expansion
        // const dailyUsage = await this.usageRepo.getDailyUsageStats(tenantId);
        // if (dailyUsage >= plan.daily_token_limit) { throw new Error('Daily budget exceeded'); }
    }

    /**
     * Estimates tokens for a prompt (Naive estimation: characters / 4)
     */
    estimatePromptTokens(prompt: string): number {
        if (!prompt) return 0;
        return Math.ceil(prompt.length / 4);
    }
}
