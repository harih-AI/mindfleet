import { AIUsageRepository } from '../repositories/ai_usage_repository';
import { AIUsage } from '../types';

export class AIUsageLedgerService {
    constructor(private usageRepo: AIUsageRepository) {}

    /**
     * Retrieves recent AI usage records for a tenant.
     * Perfect for observability and audit trails.
     */
    async getLedger(tenantId: string, limit: number = 50): Promise<AIUsage[]> {
        return this.usageRepo.findRecentByTenant(tenantId, limit);
    }

    /**
     * Retrieves a summary of total tokens used by a tenant.
     */
    async getUsageSummary(tenantId: string): Promise<{ total_tokens: number, requests: number }> {
        return this.usageRepo.getTenantUsageStats(tenantId);
    }
}
