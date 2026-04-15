import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { ShopRepository } from '../src/repositories/ShopRepository';
import { ShopCadenceRepository } from '../src/repositories/ShopCadenceRepository';
import { CreditLimitRepository } from '../src/repositories/CreditLimitRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/ShopRepository');
vi.mock('../src/repositories/ShopCadenceRepository');
vi.mock('../src/repositories/CreditLimitRepository');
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

describe('Shop Eligibility Integration', () => {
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

    it('should return eligible shops via API', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(ShopRepository.prototype, 'findByTenantId').mockResolvedValue([
            { id: 's-1', name: 'Shop 1', status: 'active' }
        ] as any);
        vi.spyOn(ShopCadenceRepository.prototype, 'findByTenantId').mockResolvedValue([
            { shop_id: 's-1', cadence_type: 'daily' }
        ] as any);
        vi.spyOn(CreditLimitRepository.prototype, 'findByTenantId').mockResolvedValue([] as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/eligibility',
            headers: validHeaders,
            payload: {
                dispatch_date: '2026-03-15'
            }
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.eligible_shops).toHaveLength(1);
        expect(data.eligible_shops[0].shop_name).toBe('Shop 1');
    });

    it('should return error if dispatch_date is missing', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/eligibility',
            headers: validHeaders,
            payload: {}
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().error).toContain('dispatch_date is required');
    });
});
