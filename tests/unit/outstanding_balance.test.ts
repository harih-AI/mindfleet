import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OutstandingBalanceService } from '../../src/services/outstanding_balance_service';

describe('OutstandingBalanceService', () => {
    let service: OutstandingBalanceService;

    const mockInvoiceRepo = {
        findByShopId: vi.fn(),
        create: vi.fn(),
        findById: vi.fn(),
        createTransactional: vi.fn(),
        createBatch: vi.fn(),
        findByRunId: vi.fn(),
        getLatestSequence: vi.fn()
    };

    const tenantId = 't-1';
    const shopId = 'shop-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new OutstandingBalanceService(mockInvoiceRepo as any);
    });

    it('should calculate outstanding balance and aging buckets', async () => {
        const now = new Date();
        const dateCurrent = new Date(now.getTime() - (5 * 24 * 60 * 60 * 1000)).toISOString(); // 5 days ago
        const date30 = new Date(now.getTime() - (35 * 24 * 60 * 60 * 1000)).toISOString(); // 35 days ago
        const date60 = new Date(now.getTime() - (65 * 24 * 60 * 60 * 1000)).toISOString(); // 65 days ago
        const date90 = new Date(now.getTime() - (95 * 24 * 60 * 60 * 1000)).toISOString(); // 95 days ago

        mockInvoiceRepo.findByShopId.mockResolvedValue([
            { id: 'inv-1', total_amount: 500, paid_amount: 100, created_at: dateCurrent }, // 400 outstanding (current)
            { id: 'inv-2', total_amount: 300, paid_amount: 0, created_at: date30 },        // 300 outstanding (30)
            { id: 'inv-3', total_amount: 200, paid_amount: 50, created_at: date60 },       // 150 outstanding (60)
            { id: 'inv-4', total_amount: 250, paid_amount: 50, created_at: date90 }        // 200 outstanding (90)
        ]);

        const result = await service.getShopCreditStatus(tenantId, shopId);

        expect(result.outstanding_balance).toBe(1050);
        expect(result.aging.current).toBe(400);
        expect(result.aging.overdue_30).toBe(300);
        expect(result.aging.overdue_60).toBe(150);
        expect(result.aging.overdue_90).toBe(200);
    });

    it('should skip fully paid invoices', async () => {
        mockInvoiceRepo.findByShopId.mockResolvedValue([
            { id: 'inv-1', total_amount: 500, paid_amount: 500, created_at: new Date().toISOString() }
        ]);

        const result = await service.getShopCreditStatus(tenantId, shopId);

        expect(result.outstanding_balance).toBe(0);
        expect(result.aging.current).toBe(0);
    });

    it('should return zeros for shop with no invoices', async () => {
        mockInvoiceRepo.findByShopId.mockResolvedValue([]);

        const result = await service.getShopCreditStatus(tenantId, shopId);

        expect(result.outstanding_balance).toBe(0);
        expect(result.aging.current).toBe(0);
        expect(result.aging.overdue_30).toBe(0);
    });
});
