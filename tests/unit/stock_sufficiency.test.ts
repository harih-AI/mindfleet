import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StockSufficiencyService } from '../../src/services/stock_sufficiency_service';

describe('StockSufficiencyService', () => {
    let service: StockSufficiencyService;

    const mockBatchRepo = {
        getAvailableStockBySKUs: vi.fn()
    };

    const mockLineItemRepo = {
        findByRunId: vi.fn()
    };

    const tenantId = 't-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new StockSufficiencyService(mockBatchRepo as any, mockLineItemRepo as any);
    });

    it('should return valid if demand is met by available stock', async () => {
        // Demand: SKU-1 (10), SKU-2 (20)
        mockLineItemRepo.findByRunId.mockResolvedValue([
            { sku_id: 'SKU-1', quantity: 10 },
            { sku_id: 'SKU-2', quantity: 20 }
        ]);

        // Availability: SKU-1 (100), SKU-2 (20)
        mockBatchRepo.getAvailableStockBySKUs.mockResolvedValue({
            'SKU-1': 100,
            'SKU-2': 20
        });

        const result = await service.validateRunStock(tenantId, runId);

        expect(result.validation_status).toBe('valid');
        expect(result.validated_skus).toHaveLength(2);
        expect(result.validated_skus.find(s => s.sku_id === 'SKU-2')?.is_sufficient).toBe(true);
    });

    it('should return insufficient_stock if any SKU demand is not met', async () => {
        // Demand: SKU-1 (50)
        mockLineItemRepo.findByRunId.mockResolvedValue([
            { sku_id: 'SKU-1', quantity: 50 }
        ]);

        // Availability: SKU-1 (49)
        mockBatchRepo.getAvailableStockBySKUs.mockResolvedValue({
            'SKU-1': 49
        });

        const result = await service.validateRunStock(tenantId, runId);

        expect(result.validation_status).toBe('insufficient_stock');
        expect(result.validated_skus[0].is_sufficient).toBe(false);
        expect(result.validated_skus[0].available_quantity).toBe(49);
    });

    it('should return valid if there is no demand', async () => {
        mockLineItemRepo.findByRunId.mockResolvedValue([]);

        const result = await service.validateRunStock(tenantId, runId);

        expect(result.validation_status).toBe('valid');
        expect(result.validated_skus).toHaveLength(0);
    });
});
