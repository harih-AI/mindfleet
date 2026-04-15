import { ShopRepository } from '../repositories/ShopRepository';
import { ShopCadenceRepository } from '../repositories/ShopCadenceRepository';
import { CreditLimitRepository } from '../repositories/CreditLimitRepository';
import { Shop, ShopCadence, CreditLimit } from '../types';

export class ShopEligibilityService {
    constructor(
        private shopRepo: ShopRepository,
        private cadenceRepo: ShopCadenceRepository,
        private creditRepo: CreditLimitRepository
    ) { }

    async getEligibleShops(tenantId: string, dispatchDate: string): Promise<Shop[]> {
        // 1. Fetch all data for the tenant
        const [shops, cadences, credits] = await Promise.all([
            this.shopRepo.findByTenantId(tenantId),
            this.cadenceRepo.findByTenantId(tenantId),
            this.creditRepo.findByTenantId(tenantId)
        ]);

        const targetDate = new Date(dispatchDate);
        const targetDay = targetDate.getDay(); // 0 (Sun) - 6 (Sat)

        // Maps for quick lookup
        const cadenceMap = new Map<string, ShopCadence>(cadences.map(c => [c.shop_id, c]));
        const creditMap = new Map<string, CreditLimit>(credits.map(c => [c.shop_id, c]));

        // 2. Filter shops
        return shops.filter(shop => {
            // STEP 2: Shop Status Filter
            if (shop.status?.toLowerCase() !== 'active') return false;

            // STEP 4: Credit Hold Validation
            const credit = creditMap.get(shop.id);
            if (credit && credit.credit_hold) return false;

            // STEP 3: Cadence Filter
            const cadence = cadenceMap.get(shop.id);
            if (!cadence) {
                // FALLBACK: If missing explicit cadence record (row in shop_cadence), 
                // check if shop object itself has a cadence property or default to 'daily'.
                const shopCadence = shop.cadence?.toLowerCase();
                if (shopCadence === 'daily' || !shopCadence) {
                    return true;
                }
                return false;
            }

            return this.isEligibleByCadence(cadence, targetDate, targetDay);
        });
    }

    private isEligibleByCadence(cadence: ShopCadence, date: Date, day: number): boolean {
        switch (cadence.cadence_type) {
            case 'daily':
                return true;
            case 'weekly':
                return cadence.day_of_week === day;
            case 'alternate_day':
                // logic: (date - baseline) % 2 === 0
                // For simplicity, use the day of the year or epoch days
                const epochDays = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
                return epochDays % 2 === 0;
            case 'custom':
                // In a real app, logic would be in custom_config
                return true;
            default:
                return false;
        }
    }
}
