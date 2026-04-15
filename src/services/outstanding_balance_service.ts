import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { Invoice } from '../types';

export interface AgingBuckets {
    current: number;      // 0-30 days
    overdue_30: number;   // 31-60 days
    overdue_60: number;   // 61-90 days
    overdue_90: number;   // 90+ days
}

export interface ShopCreditStatus {
    shop_id: string;
    outstanding_balance: number;
    aging: AgingBuckets;
}

export class OutstandingBalanceService {
    constructor(private invoiceRepo: InvoiceRepository) {}

    async getShopCreditStatus(tenantId: string, shopId: string): Promise<ShopCreditStatus> {
        // 1. Fetch all invoices for the shop
        const invoices = await this.invoiceRepo.findByShopId(tenantId, shopId);

        let totalOutstanding = 0;
        const aging: AgingBuckets = {
            current: 0,
            overdue_30: 0,
            overdue_60: 0,
            overdue_90: 0
        };

        const now = new Date();

        for (const invoice of invoices) {
            const total = Number(invoice.total_amount);
            const paid = Number(invoice.paid_amount || 0);
            const outstanding = total - paid;

            if (outstanding <= 0) continue;

            totalOutstanding += outstanding;

            // 2. Classify into aging buckets based on created_at (as a proxy for invoice date)
            const createdAt = new Date(invoice.created_at);
            const diffTime = Math.abs(now.getTime() - createdAt.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays <= 30) {
                aging.current += outstanding;
            } else if (diffDays <= 60) {
                aging.overdue_30 += outstanding;
            } else if (diffDays <= 90) {
                aging.overdue_60 += outstanding;
            } else {
                aging.overdue_90 += outstanding;
            }
        }

        return {
            shop_id: shopId,
            outstanding_balance: totalOutstanding,
            aging
        };
    }
}
