import { TenantConfigRepository } from '../repositories/TenantConfigRepository';
import { EventJournalService } from './EventJournalService';
import { EventCategory, EntityType } from '../constants/events';

// ── Schema: allowed keys with their expected value types ────────────────────
const CONFIG_SCHEMA: Record<string, 'boolean' | 'number' | 'string' | 'object'> = {
    dispatch_enabled:           'boolean',
    auto_route_generation:      'boolean',
    enable_live_tracking:       'boolean',
    enable_route_optimizer:     'boolean',
    enable_auto_dispatch:       'boolean',
    max_vehicle_capacity:       'number',
    max_shops_per_run:          'number',
    max_staff_count:            'number',
    default_timezone:           'string',
    currency_code:              'string',
    dispatch_policy:            'object',
};

const SNAKE_CASE_REGEX = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

export class TenantConfigService {
    constructor(
        private configRepo: TenantConfigRepository,
        private eventJournal: EventJournalService
    ) { }

    // ── Validate key & value ──────────────────────────────────────────────────
    private validate(key: string, value: any): void {
        if (!SNAKE_CASE_REGEX.test(key)) throw new Error(`Invalid config_key: "${key}". Must be snake_case.`);

        const expectedType = CONFIG_SCHEMA[key];
        if (!expectedType) throw new Error(`Unknown config_key: "${key}". Not in allowed schema.`);

        const actualType = Array.isArray(value) ? 'object' : typeof value;
        if (actualType !== expectedType) {
            throw new Error(`Invalid value type for "${key}": expected ${expectedType}, got ${actualType}.`);
        }
    }

    // ── Set (create or update) ────────────────────────────────────────────────
    async set(
        tenantId: string,
        actorUserId: string,
        configKey: string,
        configValue: any
    ): Promise<{ config_key: string; config_value: any }> {
        this.validate(configKey, configValue);

        const row = await this.configRepo.findByKey(tenantId, configKey);
        const config = await this.configRepo.upsert(tenantId, configKey, configValue);

        // Authoritative record of configuration change
        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: row ? 'ConfigUpdated' : 'ConfigCreated',
            event_category: EventCategory.Config,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                config_key: configKey,
                config_value: configValue
            }
        });

        return { config_key: config.config_key, config_value: config.config_value };
    }

    // ── Get all as flat key→value map ─────────────────────────────────────────
    async getAll(tenantId: string): Promise<{ tenant_id: string; configurations: Record<string, any> }> {
        const rows = await this.configRepo.findAll(tenantId);
        const configurations: Record<string, any> = {};
        for (const row of rows) {
            configurations[row.config_key] = row.config_value;
        }
        return { tenant_id: tenantId, configurations };
    }

    // ── Get single key ────────────────────────────────────────────────────────
    async get(tenantId: string, configKey: string): Promise<any> {
        const row = await this.configRepo.findByKey(tenantId, configKey);
        if (!row) throw new Error(`Config key "${configKey}" not found for this tenant.`);
        return row.config_value;
    }

    // ── Feature flag shorthand ────────────────────────────────────────────────
    async getFeatureFlags(tenantId: string): Promise<Record<string, boolean>> {
        const rows = await this.configRepo.findAll(tenantId);
        const flags: Record<string, boolean> = {};
        for (const row of rows) {
            const expectedType = CONFIG_SCHEMA[row.config_key];
            if (expectedType === 'boolean') {
                flags[row.config_key] = row.config_value;
            }
        }
        return flags;
    }
}
