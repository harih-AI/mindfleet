import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantUsageService } from '../../src/services/TenantUsageService';

const mockUsageRepo = {
    increment: vi.fn(),
    findByTenantId: vi.fn()
};

const mockEventRepo = {
    logEvent: vi.fn()
};

describe('TenantUsageService', () => {
    let service: TenantUsageService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantUsageService(
            mockUsageRepo as any,
            mockEventRepo as any
        );
    });

    it('should track generic usage', async () => {
        await service.trackUsage('t1', 'u1', 'api_requests_total');
        expect(mockUsageRepo.increment).toHaveBeenCalledWith('t1', 'api_requests_total', 1);
    });

    it('should track AI tokens and log threshold event if exceeded', async () => {
        await service.trackAITokens('t1', 'u1', 6000);
        
        expect(mockUsageRepo.increment).toHaveBeenCalledWith('t1', 'ai_tokens_consumed', 6000);
        expect(mockUsageRepo.increment).toHaveBeenCalledWith('t1', 'ai_requests_total', 1);
        
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantUsageThresholdReached',
            metadata: expect.objectContaining({ value: 6000 })
        }));
    });

    it('should track AI tokens WITHOUT threshold event if below limit', async () => {
        await service.trackAITokens('t1', 'u1', 100);
        
        expect(mockUsageRepo.increment).toHaveBeenCalledWith('t1', 'ai_tokens_consumed', 100);
        expect(mockEventRepo.logEvent).not.toHaveBeenCalled();
    });

    it('should return usage summary as a map', async () => {
        mockUsageRepo.findByTenantId.mockResolvedValue([
            { metric_key: 'api_requests_total', metric_value: 100 },
            { metric_key: 'ai_tokens_consumed', metric_value: 500 }
        ]);

        const summary = await service.getUsageSummary('t1');
        
        expect(summary.api_requests_total).toBe(100);
        expect(summary.ai_tokens_consumed).toBe(500);
    });
});
