import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InvoiceGenerationService } from '../../src/services/invoice_generation_service';

describe('InvoiceGenerationService', () => {
    let service: InvoiceGenerationService;

    const mockInvoiceRepo = {
        createTransactional: vi.fn(),
        getLatestSequence: vi.fn(),
        create: vi.fn(),
        findByRunId: vi.fn()
    };

    const mockRunRepo = {
        findById: vi.fn(),
        findByDate: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        approve: vi.fn(),
        startExecution: vi.fn()
    };

    const mockDispatchItemRepo = {
        findByRunId: vi.fn(),
        create: vi.fn(),
        attachPhotos: vi.fn()
    };

    const mockSkuRepo = {
        findByIds: vi.fn(),
        findActiveByTenantId: vi.fn()
    };

    const tenantId = 't-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new InvoiceGenerationService(
            mockInvoiceRepo as any,
            mockRunRepo as any,
            mockDispatchItemRepo as any,
            mockSkuRepo as any
        );
    });

    it('should generate invoices for a completed run', async () => {
        // 1. Mock run
        mockRunRepo.findById.mockResolvedValue({
            id: runId,
            status: 'COMPLETED'
        });

        // 2. Mock dispatch items
        const shopId = 'shop-1';
        mockDispatchItemRepo.findByRunId.mockResolvedValue([
            { sku_id: 'sku-1', quantity: 10, shop_id: shopId }
        ]);

        // 3. Mock SKU price
        mockSkuRepo.findByIds.mockResolvedValue([
            { id: 'sku-1', unit_price: 15.0 }
        ]);

        // 4. Mock sequence
        mockInvoiceRepo.getLatestSequence.mockResolvedValue(100);

        const count = await service.generateInvoicesForRun(tenantId, runId);

        expect(count).toBe(1);
        expect(mockInvoiceRepo.createTransactional).toHaveBeenCalledWith(
            tenantId,
            shopId,
            runId,
            expect.stringContaining('INV-t-1-000101'),
            150.0, // 10 * 15.0
            expect.arrayContaining([
                expect.objectContaining({
                    sku_id: 'sku-1',
                    quantity: 10,
                    unit_price: 15.0,
                    line_total: 150.0
                })
            ])
        );
    });

    it('should throw error if run is not found', async () => {
        mockRunRepo.findById.mockResolvedValue(null);
        await expect(service.generateInvoicesForRun(tenantId, runId))
            .rejects.toThrow(/not found/);
    });

    it('should throw error if run is not completed', async () => {
        mockRunRepo.findById.mockResolvedValue({
            id: runId,
            status: 'PLANNED'
        });

        await expect(service.generateInvoicesForRun(tenantId, runId))
            .rejects.toThrow(/not completed/);
    });

    it('should return 0 if no line items are found', async () => {
        mockRunRepo.findById.mockResolvedValue({
            id: runId,
            status: 'COMPLETED'
        });
        mockDispatchItemRepo.findByRunId.mockResolvedValue([]);

        const count = await service.generateInvoicesForRun(tenantId, runId);
        expect(count).toBe(0);
    });
});
