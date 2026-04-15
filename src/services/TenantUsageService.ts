import { TenantUsageRepository } from '../repositories/TenantUsageRepository';
import { EventJournalService } from './EventJournalService';
import { TenantUsageMetric } from '../types';
import { EventCategory, EntityType } from '../constants/events';

export class TenantUsageService {
    constructor(
        private usageRepo: TenantUsageRepository,
        private eventJournal: EventJournalService
    ) {}

    /**
     * Tracks a generic operational metric.
     */
    async trackUsage(tenantId: string, userId: string, metricKey: string, incrementBy: number = 1): Promise<void> {
        await this.usageRepo.increment(tenantId, metricKey, incrementBy);
    }

    /**
     * Specialized method for AI token tracking.
     */
    async trackAITokens(tenantId: string, userId: string, tokens: number): Promise<void> {
        await this.trackUsage(tenantId, userId, 'ai_tokens_consumed', tokens);
        await this.trackUsage(tenantId, userId, 'ai_requests_total', 1);
        
        // Threshold Event Logging
        if (tokens > 5000) {
            await this.eventJournal.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                event_type: 'UsageThresholdReached',
                event_category: EventCategory.System,
                entity_type: EntityType.Tenant,
                entity_id: tenantId,
                metadata: { metric: 'ai_tokens_consumed', value: tokens }
            });
        }
    }

    /**
     * Retrieves usage summary map for a tenant.
     */
    async getUsageSummary(tenantId: string): Promise<Record<string, number>> {
        const metrics = await this.usageRepo.findByTenantId(tenantId);
        const summary: Record<string, number> = {};
        metrics.forEach(m => {
            summary[m.metric_key] = Number(m.metric_value);
        });
        return summary;
    }
}
