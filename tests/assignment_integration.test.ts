import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { StaffRepository } from '../src/repositories/StaffRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/StaffRepository');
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

describe('Staff Assignment Integration', () => {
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

    it('should return assignments via API', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(StaffRepository.prototype, 'findActiveDeliveryStaff').mockResolvedValue([
            { id: 'st-1', max_stops: 20 }
        ] as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/assign_staff',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123',
                clusters: [
                    { cluster_id: 'c-1', shops: ['s-1', 's-2'] }
                ]
            }
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.assignments).toHaveLength(1);
        expect(data.assignments[0].staff_id).toBe('st-1');
    });

    it('should return 400 if staff capacity exceeded', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(StaffRepository.prototype, 'findActiveDeliveryStaff').mockResolvedValue([
            { id: 'st-1', max_stops: 1 }
        ] as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/assign_staff',
            headers: validHeaders,
            payload: {
                dispatch_run_id: 'run-123',
                clusters: [
                    { cluster_id: 'c-1', shops: ['s-1', 's-2'] } // 2 shops > 1 max_stop
                ]
            }
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().error).toContain('exceeds capacity');
    });
});
