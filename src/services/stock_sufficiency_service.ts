import { InventoryBatchRepository } from '../repositories/InventoryBatchRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';

export interface SKUValidationResult {
    sku_id: string;
    required_quantity: number;
    available_quantity: number;
    is_sufficient: boolean;
}

export interface ValidationSummary {
    dispatch_run_id: string;
    validation_status: 'valid' | 'insufficient_stock';
    validated_skus: SKUValidationResult[];
}

export class StockSufficiencyService {
    constructor(
        private batchRepo: InventoryBatchRepository,
        private lineItemRepo: DispatchLineItemRepository
    ) {}

    async validateRunStock(tenantId: string, dispatchRunId: string): Promise<ValidationSummary> {
        // 1. Fetch demand
        const lineItems = await this.lineItemRepo.findByRunId(tenantId, dispatchRunId);
        
        if (lineItems.length === 0) {
            return {
                dispatch_run_id: dispatchRunId,
                validation_status: 'valid',
                validated_skus: []
            };
        }

        // 2. Aggregate demand by SKU
        const demandMap: Record<string, number> = {};
        lineItems.forEach(item => {
            demandMap[item.sku_id] = (demandMap[item.sku_id] || 0) + item.quantity;
        });

        const skuIds = Object.keys(demandMap);

        // 3. Fetch availability
        const availabilityMap = await this.batchRepo.getAvailableStockBySKUs(tenantId, skuIds);

        // 4. Compare
        const validatedSkus: SKUValidationResult[] = [];
        let allSufficient = true;

        for (const skuId of skuIds) {
            const required = demandMap[skuId];
            const available = availabilityMap[skuId] || 0;
            const isSufficient = available >= required;

            if (!isSufficient) allSufficient = false;

            validatedSkus.push({
                sku_id: skuId,
                required_quantity: required,
                available_quantity: available,
                is_sufficient: isSufficient
            });
        }

        return {
            dispatch_run_id: dispatchRunId,
            validation_status: allSufficient ? 'valid' : 'insufficient_stock',
            validated_skus: validatedSkus
        };
    }
}
