import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ShopEligibilityService } from '../../src/services/shop_eligibility_service';
import { Shop, ShopCadence, CreditLimit } from '../../src/types';

describe('ShopEligibilityService', () => {
    let service: ShopEligibilityService;
    const mockShopRepo = {
        findByTenantId: vi.fn(),
    };
    const mockCadenceRepo = {
        findByTenantId: vi.fn(),
    };
    const mockCreditRepo = {
        findByTenantId: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new ShopEligibilityService(
            mockShopRepo as any,
            mockCadenceRepo as any,
            mockCreditRepo as any
        );
    });

    const tenantId = 't-1';
    const dispatchDate = '2026-03-20'; // Friday

    it('should include active shops with matching cadence', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', status: 'active' },
            { id: 's-2', name: 'Shop 2', status: 'active' },
        ];
        const cadences: Partial<ShopCadence>[] = [
            { shop_id: 's-1', cadence_type: 'daily' },
            { shop_id: 's-2', cadence_type: 'weekly', day_of_week: 5 }, // Friday
        ];

        mockShopRepo.findByTenantId.mockResolvedValue(shops);
        mockCadenceRepo.findByTenantId.mockResolvedValue(cadences);
        mockCreditRepo.findByTenantId.mockResolvedValue([]);

        const result = await service.getEligibleShops(tenantId, dispatchDate);

        expect(result).toHaveLength(2);
        expect(result.map(s => s.id)).toContain('s-1');
        expect(result.map(s => s.id)).toContain('s-2');
    });

    it('should exclude inactive shops', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', status: 'inactive' },
        ];
        mockShopRepo.findByTenantId.mockResolvedValue(shops);
        mockCadenceRepo.findByTenantId.mockResolvedValue([{ shop_id: 's-1', cadence_type: 'daily' }]);
        mockCreditRepo.findByTenantId.mockResolvedValue([]);

        const result = await service.getEligibleShops(tenantId, dispatchDate);

        expect(result).toHaveLength(0);
    });

    it('should exclude shops on credit hold', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', status: 'active' },
        ];
        mockShopRepo.findByTenantId.mockResolvedValue(shops);
        mockCadenceRepo.findByTenantId.mockResolvedValue([{ shop_id: 's-1', cadence_type: 'daily' }]);
        mockCreditRepo.findByTenantId.mockResolvedValue([{ shop_id: 's-1', credit_hold: true }]);

        const result = await service.getEligibleShops(tenantId, dispatchDate);

        expect(result).toHaveLength(0);
    });

    it('should exclude shops with non-matching weekly cadence', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', status: 'active' },
        ];
        mockShopRepo.findByTenantId.mockResolvedValue(shops);
        mockCadenceRepo.findByTenantId.mockResolvedValue([{ shop_id: 's-1', cadence_type: 'weekly', day_of_week: 1 }]); // Monday

        const result = await service.getEligibleShops(tenantId, dispatchDate);

        expect(result).toHaveLength(0);
    });
});
