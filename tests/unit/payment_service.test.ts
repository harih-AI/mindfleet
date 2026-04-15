import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentService } from '../../src/services/payment_service';

describe('PaymentService', () => {
    let service: PaymentService;

    const mockPaymentRepo = {
        recordPayment: vi.fn(),
        findByInvoiceId: vi.fn()
    };

    const mockInvoiceRepo = {
        findById: vi.fn(),
        create: vi.fn(),
        createTransactional: vi.fn(),
        createBatch: vi.fn(),
        findByRunId: vi.fn(),
        getLatestSequence: vi.fn()
    };

    const tenantId = 't-1';
    const userId = 'u-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new PaymentService(
            mockPaymentRepo as any,
            mockInvoiceRepo as any
        );
    });

    it('should record a partial payment correctly', async () => {
        const invoiceId = 'inv-123';
        mockInvoiceRepo.findById.mockResolvedValue({
            id: invoiceId,
            total_amount: 1000,
            paid_amount: 0,
            payment_status: 'unpaid'
        });

        mockPaymentRepo.recordPayment.mockResolvedValue({
            payment_id: 'p-1',
            invoice_id: invoiceId,
            payment_status: 'partial',
            paid_amount: 400
        });

        const result = await service.recordPayment(tenantId, userId, {
            invoice_id: invoiceId,
            payment_amount: 400,
            payment_method: 'cash'
        });

        expect(result.payment_status).toBe('partial');
        expect(result.paid_amount).toBe(400);
        expect(mockPaymentRepo.recordPayment).toHaveBeenCalledWith(
            tenantId,
            userId,
            invoiceId,
            400,
            'cash',
            undefined
        );
    });

    it('should record a full payment correctly', async () => {
        const invoiceId = 'inv-full';
        mockInvoiceRepo.findById.mockResolvedValue({
            id: invoiceId,
            total_amount: 500,
            paid_amount: 0,
            payment_status: 'unpaid'
        });

        mockPaymentRepo.recordPayment.mockResolvedValue({
            payment_id: 'p-full',
            invoice_id: invoiceId,
            payment_status: 'paid',
            paid_amount: 500
        });

        const result = await service.recordPayment(tenantId, userId, {
            invoice_id: invoiceId,
            payment_amount: 500,
            payment_method: 'bank_transfer'
        });

        expect(result.payment_status).toBe('paid');
        expect(result.paid_amount).toBe(500);
    });

    it('should reject payment if invoice is not found', async () => {
        mockInvoiceRepo.findById.mockResolvedValue(null);

        await expect(service.recordPayment(tenantId, userId, {
            invoice_id: 'inv-none',
            payment_amount: 100,
            payment_method: 'cash'
        })).rejects.toThrow(/not found/);
    });

    it('should reject overpayment attempt', async () => {
        const invoiceId = 'inv-over';
        mockInvoiceRepo.findById.mockResolvedValue({
            id: invoiceId,
            total_amount: 1000,
            paid_amount: 800,
            payment_status: 'partial'
        });

        await expect(service.recordPayment(tenantId, userId, {
            invoice_id: invoiceId,
            payment_amount: 300, // 800 + 300 = 1100 > 1000
            payment_method: 'cash'
        })).rejects.toThrow(/Overpayment attempt/);
    });
});
