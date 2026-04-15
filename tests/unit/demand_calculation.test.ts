import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DemandCalculationService } from '../../src/services/demand_calculation_service';
import { SkuCatalog, ShopCadence } from '../../src/types';

describe('DemandCalculationService', () => {
    let service: DemandCalculationService;
    const mockSkuRepo = {
        findActiveByTenantId: vi.fn(),
    };
    const mockLineItemRepo = {
        createMany: vi.fn(),
        deleteByRunId: vi.fn(),
    };
    const mockCadenceRepo = {
        findByTenantId: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DemandCalculationService(
            mockSkuRepo as any,
            mockLineItemRepo as any,
            mockCadenceRepo as any
        );
    });

    const tenantId = 't-1';
    const runId = 'r-1';
    const shopIds = ['s-1', 's-2'];

    it('should calculate demand using baseline qty and multipliers', async () => {
        const skus: Partial<SkuCatalog>[] = [
            { id: 'sku-1', default_dispatch_qty: 10, status: 'active' },
            { id: 'sku-2', default_dispatch_qty: 5, status: 'active' },
        ];
        const cadences: Partial<ShopCadence>[] = [
            { shop_id: 's-1', custom_config: { multiplier: 2 } },
        ];

        mockSkuRepo.findActiveByTenantId.mockResolvedValue(skus);
        mockCadenceRepo.findByTenantId.mockResolvedValue(cadences);

        await service.calculateAndPersistDemand(tenantId, runId, shopIds);

        expect(mockLineItemRepo.deleteByRunId).toHaveBeenCalledWith(tenantId, runId);
        expect(mockLineItemRepo.createMany).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ shop_id: 's-1', sku_id: 'sku-1', quantity: 20 }),
            expect.objectContaining({ shop_id: 's-1', sku_id: 'sku-2', quantity: 10 }),
            expect.objectContaining({ shop_id: 's-2', sku_id: 'sku-1', quantity: 10 }),
            expect.objectContaining({ shop_id: 's-2', sku_id: 'sku-2', quantity: 5 }),
        ]));
    });

    it('should filter out zero demand items', async () => {
        const skus: Partial<SkuCatalog>[] = [
            { id: 'sku-1', default_dispatch_qty: 0, status: 'active' },
            { id: 'sku-2', default_dispatch_qty: 10, status: 'active' },
        ];
        mockSkuRepo.findActiveByTenantId.mockResolvedValue(skus);
        mockCadenceRepo.findByTenantId.mockResolvedValue([]);

        await service.calculateAndPersistDemand(tenantId, runId, ['s-1']);

        expect(mockLineItemRepo.createMany).toHaveBeenCalledWith([
            expect.objectContaining({ sku_id: 'sku-2', quantity: 10 })
        ]);
        expect(mockLineItemRepo.createMany).not.toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ sku_id: 'sku-1' })
        ]));
    });

    it('should throw if no active SKUs found', async () => {
        mockSkuRepo.findActiveByTenantId.mockResolvedValue([]);
        await expect(service.calculateAndPersistDemand(tenantId, runId, shopIds))
            .rejects.toThrow('No active SKUs found');
    });
});
