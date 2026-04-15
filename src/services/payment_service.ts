import { PaymentRepository } from '../repositories/PaymentRepository';
import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { EventJournalService } from './EventJournalService';
import { EventCategory } from '../constants/events';

export class PaymentService {
    constructor(
        private paymentRepo: PaymentRepository,
        private invoiceRepo: InvoiceRepository,
        private eventJournal: EventJournalService
    ) {}

    async recordPayment(
        tenantId: string,
        userId: string,
        params: {
            invoice_id: string;
            payment_amount: number;
            payment_method: string;
            payment_reference?: string;
        }
    ) {
        // 1. Validate Invoice
        const invoice = await this.invoiceRepo.findById(tenantId, params.invoice_id);
        if (!invoice) {
            throw new Error(`Invoice ${params.invoice_id} not found`);
        }

        // 2. Validate Overpayment
        const remaining = Number(invoice.total_amount) - Number(invoice.paid_amount);
        if (params.payment_amount > remaining) {
            throw new Error(`Overpayment attempt. Remaining balance: ${remaining}, Attempted: ${params.payment_amount}`);
        }

        // 3. Record Payment via RPC (Transactionally updates invoice too)
        const result = await this.paymentRepo.recordPayment(
            tenantId,
            userId,
            params.invoice_id,
            params.payment_amount,
            params.payment_method,
            params.payment_reference
        );

        // 4. Log Event
        try {
            await this.eventJournal.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                event_type: 'PaymentRecorded',
                event_category: EventCategory.Billing,
                entity_type: 'invoice',
                entity_id: params.invoice_id,
                metadata: {
                    amount: params.payment_amount,
                    method: params.payment_method,
                    reference: params.payment_reference,
                    invoice_number: invoice.invoice_number
                }
            });
        } catch (eventError) {
            console.error('Failed to log payment event:', eventError);
        }

        return result;
    }

    async listAll(tenantId: string) {
        return await this.paymentRepo.findByTenantId(tenantId);
    }

    async getPayment(tenantId: string, id: string) {
        return await this.paymentRepo.findById(tenantId, id);
    }

    async listByShop(tenantId: string, shopId: string) {
        return await this.paymentRepo.findByShopId(tenantId, shopId);
    }
}
