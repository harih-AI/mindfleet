import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository';
import { InvoiceLineItemRepository } from '../repositories/InvoiceLineItemRepository';
import { SkuCatalog } from '../types';

export class InvoiceGenerationService {
    constructor(
        private invoiceRepo: InvoiceRepository,
        private runRepo: DispatchRunRepository,
        private dispatchItemRepo: DispatchLineItemRepository,
        private skuRepo: SkuCatalogRepository,
        private lineItemRepo: InvoiceLineItemRepository
    ) {}

    // ... (generateInvoicesForRun omitted for brevity, keeping existing implementation)
    // Actually I'll include it or use multiple chunks to be safe. 
    // I'll just use the replace tool carefully.

    /**
     * Generates invoices for all shops in a completed dispatch run.
     */
    async generateInvoicesForRun(tenantId: string, runId: string): Promise<number> {
        // (Existing implementation stays exactly the same)
        const run = await this.runRepo.findById(tenantId, runId);
        if (!run) throw new Error(`Dispatch run ${runId} not found`);

        if (run.status.toUpperCase() !== 'COMPLETED' && run.status.toUpperCase() !== 'EXECUTING') {
            throw new Error(`Dispatch run ${runId} is not eligible for invoicing. Current status: ${run.status}`);
        }

        const dispatchItems = await this.dispatchItemRepo.findByRunId(tenantId, runId);
        if (dispatchItems.length === 0) return 0;

        const skuIds = [...new Set(dispatchItems.map(i => i.sku_id))];
        const skus = await this.skuRepo.findByIds(tenantId, skuIds);
        const skuMap = new Map<string, SkuCatalog>(skus.map(s => [s.id, s]));

        const shopGroups = new Map<string, any[]>();
        for (const item of dispatchItems) {
            const group = shopGroups.get(item.shop_id) || [];
            group.push(item);
            shopGroups.set(item.shop_id, group);
        }

        let generatedCount = 0;
        let sequence = await this.invoiceRepo.getLatestSequence(tenantId);

        for (const [shopId, items] of shopGroups.entries()) {
            sequence++;
            const invoiceNumber = `INV-${tenantId}-${sequence.toString().padStart(6, '0')}`;
            
            const lineItems: any[] = [];
            let totalAmount = 0;

            for (const item of items) {
                const sku = skuMap.get(item.sku_id);
                if (!sku) continue;

                const lineTotal = Number(item.quantity) * Number(sku.unit_price);
                lineItems.push({
                    sku_id: item.sku_id,
                    quantity: item.quantity,
                    unit_price: sku.unit_price,
                    line_total: lineTotal
                });
                totalAmount += lineTotal;
            }

            if (lineItems.length === 0) continue;

            await this.invoiceRepo.createTransactional(
                tenantId,
                shopId,
                runId,
                invoiceNumber,
                totalAmount,
                lineItems
            );

            generatedCount++;
        }

        return generatedCount;
    }

    async getInvoicesForRun(tenantId: string, runId: string) {
        return await this.invoiceRepo.findByRunId(tenantId, runId);
    }

    async getAllInvoices(tenantId: string) {
        return await this.invoiceRepo.findAll(tenantId);
    }

    async getInvoice(tenantId: string, id: string) {
        return await this.invoiceRepo.findById(tenantId, id);
    }

    async getInvoiceLines(tenantId: string, id: string) {
        return await this.lineItemRepo.findByInvoiceId(tenantId, id);
    }

    async cancelInvoice(tenantId: string, id: string) {
        return await this.invoiceRepo.updateStatus(tenantId, id, 'cancelled');
    }
}
