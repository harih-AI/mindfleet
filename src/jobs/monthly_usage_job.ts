import { AIUsageAggregationService } from '../services/ai_usage_aggregation_service';

/**
 * Job script meant to be triggered by a scheduler (e.g., pg_cron or an external worker).
 * Computes AI usage aggregates for the current and previous months.
 */
export class MonthlyUsageJob {
    constructor(private aggregationService: AIUsageAggregationService) {}

    async run(): Promise<void> {
        console.log('[Job: MonthlyUsageAggregation] Starting aggregation process...');
        try {
            await this.aggregationService.runAggregation();
            console.log('[Job: MonthlyUsageAggregation] Aggregation completed successfully.');
        } catch (error: any) {
            console.error('[Job: MonthlyUsageAggregation] Aggregation failed:', error.message);
            throw error;
        }
    }
}
