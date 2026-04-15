import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantConfigService } from '../../src/services/TenantConfigService';

const mockConfigRepo = {
    findByKey: vi.fn(),
    upsert: vi.fn(),
    findAll: vi.fn(),
    delete: vi.fn()
};

const mockEventRepo = {
    logEvent: vi.fn()
};

describe('TenantConfigService', () => {
    let service: TenantConfigService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantConfigService(
            mockConfigRepo as any,
            mockEventRepo as any
        );
    });

    // ── Creation ──────────────────────────────────────────────────────────────

    it('should create a config and emit ConfigCreated event', async () => {
        mockConfigRepo.findByKey.mockResolvedValue(null); // no existing record
        mockConfigRepo.upsert.mockResolvedValue({ config_key: 'dispatch_enabled', config_value: true });

        const result = await service.set('t1', 'u1', 'dispatch_enabled', true);

        expect(result.config_key).toBe('dispatch_enabled');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'ConfigCreated',
            event_category: 'CONFIG'
        }));
    });

    it('should update an existing config and emit ConfigUpdated event', async () => {
        mockConfigRepo.findByKey.mockResolvedValue({ config_key: 'dispatch_enabled', config_value: false });
        mockConfigRepo.upsert.mockResolvedValue({ config_key: 'dispatch_enabled', config_value: true });

        await service.set('t1', 'u1', 'dispatch_enabled', true);

        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'ConfigUpdated',
            event_category: 'CONFIG'
        }));
    });

    it('should retrieve all configs as flat key→value map', async () => {
        mockConfigRepo.findAll.mockResolvedValue([
            { config_key: 'dispatch_enabled', config_value: true },
            { config_key: 'max_vehicle_capacity', config_value: 200 }
        ]);

        const result = await service.getAll('t1');

        expect(result.configurations.dispatch_enabled).toBe(true);
        expect(result.configurations.max_vehicle_capacity).toBe(200);
    });

    it('should extract only boolean flags in getFeatureFlags', async () => {
        mockConfigRepo.findAll.mockResolvedValue([
            { config_key: 'dispatch_enabled', config_value: true },
            { config_key: 'max_vehicle_capacity', config_value: 200 }, // number, skipped
            { config_key: 'enable_live_tracking', config_value: false }
        ]);

        const flags = await service.getFeatureFlags('t1');

        expect(flags).toHaveProperty('dispatch_enabled', true);
        expect(flags).toHaveProperty('enable_live_tracking', false);
        expect(flags).not.toHaveProperty('max_vehicle_capacity');
    });

    // ── Validation ────────────────────────────────────────────────────────────

    it('should reject invalid snake_case key', async () => {
        await expect(service.set('t1', 'u1', 'InvalidKey', true))
            .rejects.toThrow('Invalid config_key');
    });

    it('should reject unknown config_key', async () => {
        await expect(service.set('t1', 'u1', 'unknown_flag', true))
            .rejects.toThrow('Unknown config_key');
    });

    it('should reject wrong value type (boolean expected, number given)', async () => {
        await expect(service.set('t1', 'u1', 'dispatch_enabled', 42))
            .rejects.toThrow('Invalid value type');
    });

    it('should reject wrong value type (number expected, string given)', async () => {
        await expect(service.set('t1', 'u1', 'max_vehicle_capacity', 'two-hundred'))
            .rejects.toThrow('Invalid value type');
    });

    // ── Single key retrieval ──────────────────────────────────────────────────

    it('should get a single config value', async () => {
        mockConfigRepo.findByKey.mockResolvedValue({ config_key: 'dispatch_enabled', config_value: true });

        const value = await service.get('t1', 'dispatch_enabled');

        expect(value).toBe(true);
    });

    it('should throw when key not found', async () => {
        mockConfigRepo.findByKey.mockResolvedValue(null);

        await expect(service.get('t1', 'dispatch_enabled'))
            .rejects.toThrow('not found');
    });
});
