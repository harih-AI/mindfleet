import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { SkuCatalogRepository } from '../src/repositories/SkuCatalogRepository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { ShopCadenceRepository } from '../src/repositories/ShopCadenceRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/SkuCatalogRepository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/ShopCadenceRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');

// Mock JWT
vi.mock('jsonwebtoken', () => ({
    default: {
        verify: vi.fn()
    }
}));

// Mock supabase rpc for middleware
vi.mock('../src/lib/supabase', () => ({
    supabase: {
        rpc: vi.fn().mockResolvedValue({ error: null })
    }
}));

describe('Dispatch Demand Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: userId, email: 'admin@mindfleet.com' });
    });

    const validHeaders = {
        'authorization': 'Bearer valid-token',
        'x-tenant-id': tenantId
    };

    it('should calculate and persist demand via API', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(SkuCatalogRepository.prototype, 'findActiveByTenantId').mockResolvedValue([
            { id: 'sku-1', default_dispatch_qty: 10, status: 'active' }
        ] as any);
        vi.spyOn(ShopCadenceRepository.prototype, 'findByTenantId').mockResolvedValue([] as any);
        vi.spyOn(DispatchLineItemRepository.prototype, 'deleteByRunId').mockResolvedValue();
        vi.spyOn(DispatchLineItemRepository.prototype, 'createMany').mockResolvedValue();

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/calculate_demand',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123',
                shops: ['shop-abc']
            }
        });

        expect(res.statusCode).toBe(200);
        expect(res.json().message).toContain('successfully');
    });

    it('should return 400 if input is invalid', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/calculate_demand',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123'
                // missing shops
            }
        });

        expect(res.statusCode).toBe(400);
    });
});
