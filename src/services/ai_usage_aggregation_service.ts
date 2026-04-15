import { AIUsageRepository } from '../repositories/ai_usage_repository';
import { AIUsageMonthlySummaryRepository } from '../repositories/ai_usage_monthly_summary_repository';

export class AIUsageAggregationService {
    constructor(
        private usageRepo: AIUsageRepository,
        private summaryRepo: AIUsageMonthlySummaryRepository
    ) {}

    /**
     * Triggers the monthly aggregation process.
     * Computes totals from raw ai_usage and populates ai_usage_monthly_summary.
     */
    async runAggregation(): Promise<void> {
        // 1. Fetch aggregated data from raw records
        const monthlyData = await this.usageRepo.aggregateMonthlyUsage();

        // 2. Persist to summary table
        for (const record of monthlyData) {
            await this.summaryRepo.upsert({
                tenant_id: record.tenant_id,
                usage_month: record.usage_month,
                total_requests: record.total_requests,
                prompt_tokens: record.prompt_tokens,
                completion_tokens: record.completion_tokens,
                total_tokens: record.total_tokens
            });
        }
    }
}
