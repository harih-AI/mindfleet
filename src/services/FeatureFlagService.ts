import { FeatureFlagRepository } from '../repositories/FeatureFlagRepository';
import { EventJournalService } from './EventJournalService';
import { EventCategory, EntityType } from '../constants/events';

export class FeatureFlagService {
    constructor(
        private flagRepo: FeatureFlagRepository,
        private eventJournal: EventJournalService
    ) { }

    /**
     * Resolves a feature flag for a specific tenant.
     * Fallback to false if not found.
     */
    async resolveFeatureFlag(tenantId: string, flagKey: string): Promise<boolean> {
        const flag = await this.flagRepo.findByKey(tenantId, flagKey);
        return flag ? flag.flag_value : false;
    }

    /**
     * Set a feature flag value for a tenant.
     */
    async setFlag(
        tenantId: string,
        actorUserId: string,
        flagKey: string,
        flagValue: boolean
    ): Promise<void> {
        const flag = await this.flagRepo.findByKey(tenantId, flagKey);
        await this.flagRepo.upsert(tenantId, flagKey, flagValue);

        // Record flag changes in the authoritative journal
        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: flag ? 'FeatureFlagUpdated' : 'FeatureFlagCreated',
            event_category: EventCategory.Config,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                flag_key: flagKey,
                flag_value: flagValue
            }
        });
    }

    /**
     * Get all feature flags for a tenant.
     */
    async getFlags(tenantId: string): Promise<Record<string, boolean>> {
        const rows = await this.flagRepo.findAll(tenantId);
        const flags: Record<string, boolean> = {};
        for (const row of rows) {
            flags[row.flag_key] = row.flag_value;
        }
        return flags;
    }
}
