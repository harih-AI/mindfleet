import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FeatureFlagService } from '../../src/services/FeatureFlagService';

const mockFlagRepo = {
    findByKey: vi.fn(),
    upsert: vi.fn(),
    findAll: vi.fn()
};

const mockEventRepo = {
    logEvent: vi.fn()
};

describe('FeatureFlagService', () => {
    let service: FeatureFlagService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new FeatureFlagService(
            mockFlagRepo as any,
            mockEventRepo as any
        );
    });

    it('should resolve to true when flag exists and is true', async () => {
        mockFlagRepo.findByKey.mockResolvedValue({ flag_key: 'f1', flag_value: true });
        const result = await service.resolveFeatureFlag('t1', 'f1');
        expect(result).toBe(true);
    });

    it('should resolve to false when flag exists and is false', async () => {
        mockFlagRepo.findByKey.mockResolvedValue({ flag_key: 'f1', flag_value: false });
        const result = await service.resolveFeatureFlag('t1', 'f1');
        expect(result).toBe(false);
    });

    it('should fallback to false when flag is missing', async () => {
        mockFlagRepo.findByKey.mockResolvedValue(null);
        const result = await service.resolveFeatureFlag('t1', 'f1');
        expect(result).toBe(false);
    });

    it('should emit FeatureFlagCreated when setting new flag', async () => {
        mockFlagRepo.findByKey.mockResolvedValue(null);
        await service.setFlag('t1', 'u1', 'f1', true);
        
        expect(mockFlagRepo.upsert).toHaveBeenCalledWith('t1', 'f1', true);
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'FeatureFlagCreated',
            event_category: 'CONFIG'
        }));
    });

    it('should emit FeatureFlagUpdated when updating existing flag', async () => {
        mockFlagRepo.findByKey.mockResolvedValue({ flag_key: 'f1', flag_value: false });
        await service.setFlag('t1', 'u1', 'f1', true);
        
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'FeatureFlagUpdated',
            event_category: 'CONFIG'
        }));
    });

    it('should retrieve all flags as a Record', async () => {
        mockFlagRepo.findAll.mockResolvedValue([
            { flag_key: 'f1', flag_value: true },
            { flag_key: 'f2', flag_value: false }
        ]);

        const flags = await service.getFlags('t1');
        expect(flags).toEqual({
            f1: true,
            f2: false
        });
    });
});
