import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { ShopCadenceRepository } from '../repositories/ShopCadenceRepository';
import { SkuCatalog, DispatchLineItem, ShopCadence } from '../types';

export class DemandCalculationService {
    constructor(
        private skuRepo: SkuCatalogRepository,
        private lineItemRepo: DispatchLineItemRepository,
        private cadenceRepo: ShopCadenceRepository
    ) {}

    async calculateAndPersistDemand(
        tenantId: string,
        dispatchRunId: string,
        eligibleShopIds: string[]
    ): Promise<void> {
        // 1. Fetch Active SKUs
        const skus = await this.skuRepo.findActiveByTenantId(tenantId);
        if (skus.length === 0) {
            throw new Error('No active SKUs found in catalog');
        }

        // 2. Fetch Shop Cadences for multipliers
        const cadences = await this.cadenceRepo.findByTenantId(tenantId);
        const cadenceMap = new Map<string, ShopCadence>(cadences.map(c => [c.shop_id, c]));

        const lineItems: Omit<DispatchLineItem, 'id' | 'created_at' | 'updated_at'>[] = [];

        // 3. Calculate Demand per Shop per SKU
        for (const shopId of eligibleShopIds) {
            const cadence = cadenceMap.get(shopId);
            
            // For now, multiplier is 1 unless specified in custom_config
            let multiplier = 1;
            if (cadence?.custom_config?.multiplier) {
                multiplier = cadence.custom_config.multiplier;
            }

            for (const sku of skus) {
                const baseQty = sku.default_dispatch_qty || 1;
                const quantity = Math.floor(baseQty * multiplier);

                // 4. Zero Demand Filter
                if (quantity > 0) {
                    lineItems.push({
                        tenant_id: tenantId,
                        dispatch_run_id: dispatchRunId,
                        shop_id: shopId,
                        sku_id: sku.id,
                        quantity
                    });
                }
            }
        }

        // 5. Clear existing line items for this run (idempotency)
        await this.lineItemRepo.deleteByRunId(tenantId, dispatchRunId);

        // 6. Persist results
        if (lineItems.length > 0) {
            await this.lineItemRepo.createMany(lineItems);
        }
    }
}
