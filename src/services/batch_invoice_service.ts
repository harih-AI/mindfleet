import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository';
import { SkuCatalog } from '../types';

export class BatchInvoiceService {
    constructor(
        private invoiceRepo: InvoiceRepository,
        private runRepo: DispatchRunRepository,
        private dispatchItemRepo: DispatchLineItemRepository,
        private skuRepo: SkuCatalogRepository
    ) {}

    async generateBatchInvoices(tenantId: string, runId: string): Promise<number> {
        // 1. Fetch dispatch run
        const run = await this.runRepo.findById(tenantId, runId);
        if (!run) throw new Error(`Dispatch run ${runId} not found`);

        // 2. State Validation
        if (run.status.toUpperCase() !== 'COMPLETED') {
            throw new Error(`Batch generation failed: Dispatch run ${runId} is not completed. Current status: ${run.status}`);
        }

        // 3. Fetch dispatch line items
        const dispatchItems = await this.dispatchItemRepo.findByRunId(tenantId, runId);
        if (dispatchItems.length === 0) return 0;

        // 4. Fetch SKUs for pricing
        const skuIds = [...new Set(dispatchItems.map(i => i.sku_id))];
        const skus = await this.skuRepo.findByIds(tenantId, skuIds);
        const skuMap = new Map<string, SkuCatalog>(skus.map(s => [s.id, s]));

        // 5. Group by shop_id
        const shopGroups = new Map<string, any[]>();
        for (const item of dispatchItems) {
            const group = shopGroups.get(item.shop_id) || [];
            group.push(item);
            shopGroups.set(item.shop_id, group);
        }

        // 6. Generate invoice structures
        const batchInvoices: any[] = [];
        let sequence = await this.invoiceRepo.getLatestSequence(tenantId);

        for (const [shopId, items] of shopGroups.entries()) {
            sequence++;
            const invoiceNumber = `INV-${tenantId}-${sequence.toString().padStart(6, '0')}`;
            
            const lineItems: any[] = [];
            let calculatedTotal = 0;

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
                calculatedTotal += lineTotal;
            }

            if (lineItems.length === 0) continue;

            // STEP 5: Validate Invoice Totals
            const sumOfLines = lineItems.reduce((sum, line) => sum + line.line_total, 0);
            if (Math.abs(calculatedTotal - sumOfLines) > 0.01) {
                throw new Error(`Invoice total mismatch for shop ${shopId}. Calculated: ${calculatedTotal}, Sum of lines: ${sumOfLines}`);
            }

            batchInvoices.push({
                shop_id: shopId,
                invoice_number: invoiceNumber,
                total_amount: calculatedTotal,
                items: lineItems
            });
        }

        if (batchInvoices.length === 0) return 0;

        // STEP 6: Batch Persistence
        return await this.invoiceRepo.createBatch(tenantId, runId, batchInvoices);
    }
}
