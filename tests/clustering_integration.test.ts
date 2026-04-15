import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { ShopRepository } from '../src/repositories/ShopRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/ShopRepository');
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

describe('Geo Clustering Integration', () => {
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

    it('should return clusters via API', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(ShopRepository.prototype, 'findByIds').mockResolvedValue([
            { id: 's-1', name: 'Shop 1', geo_lat: 12.91, geo_lng: 80.22 },
            { id: 's-2', name: 'Shop 2', geo_lat: 13.08, geo_lng: 80.27 }
        ] as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/cluster_shops',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123',
                shops: ['s-1', 's-2']
            }
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.clusters).toHaveLength(2);
    });

    it('should return 400 if shops array is empty', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/cluster_shops',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123',
                shops: []
            }
        });

        expect(res.statusCode).toBe(400);
    });
});
