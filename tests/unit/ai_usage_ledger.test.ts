import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIUsageLedgerService } from '../../src/services/ai_usage_ledger_service';

describe('AIUsageLedgerService', () => {
    const mockUsageRepo = {
        findRecentByTenant: vi.fn(),
        getTenantUsageStats: vi.fn()
    };
    let service: AIUsageLedgerService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIUsageLedgerService(mockUsageRepo as any);
    });

    it('should retrieve ledger records for a tenant', async () => {
        const mockRecords = [
            { id: '1', model: 'gpt-4', total_tokens: 100 },
            { id: '2', model: 'claude-3', total_tokens: 200 }
        ];
        mockUsageRepo.findRecentByTenant.mockResolvedValue(mockRecords);

        const result = await service.getLedger('tenant-1', 10);
        
        expect(result).toEqual(mockRecords);
        expect(mockUsageRepo.findRecentByTenant).toHaveBeenCalledWith('tenant-1', 10);
    });

    it('should retrieve usage summary for a tenant', async () => {
        const mockSummary = { total_tokens: 300, requests: 2 };
        mockUsageRepo.getTenantUsageStats.mockResolvedValue(mockSummary);

        const result = await service.getUsageSummary('tenant-1');
        
        expect(result).toEqual(mockSummary);
        expect(mockUsageRepo.getTenantUsageStats).toHaveBeenCalledWith('tenant-1');
    });
});
