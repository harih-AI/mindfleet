import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { InventoryBatchRepository } from '../src/repositories/InventoryBatchRepository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/InventoryBatchRepository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');
vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

describe('Stock Sufficiency API Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';
    const runId = 'r-123';

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: userId, email: 'admin@mindfleet.com' });
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
    });

    const validHeaders = {
        'authorization': 'Bearer token',
        'x-tenant-id': tenantId
    };

    it('should return 200 and valid status when stock is sufficient', async () => {
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([
            { sku_id: 's-1', quantity: 10 }
        ] as any);
        vi.spyOn(InventoryBatchRepository.prototype, 'getAvailableStockBySKUs').mockResolvedValue({
            's-1': 100
        });

        const res = await app.inject({
            method: 'GET',
            url: `/dispatch_runs/${runId}/validate-stock`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(200);
        expect(res.json().validation_status).toBe('valid');
    });

    it('should return 400 and insufficient status when stock is low', async () => {
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([
            { sku_id: 's-1', quantity: 100 }
        ] as any);
        vi.spyOn(InventoryBatchRepository.prototype, 'getAvailableStockBySKUs').mockResolvedValue({
            's-1': 50
        });

        const res = await app.inject({
            method: 'GET',
            url: `/dispatch_runs/${runId}/validate-stock`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().validation_status).toBe('insufficient_stock');
        expect(res.json().validated_skus[0].is_sufficient).toBe(false);
    });
});
