import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { ConfidenceDispatchRunRepository } from '../src/repositories/ConfidenceDispatchRunRepository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { DispatchAssignmentRepository } from '../src/repositories/dispatch_assignment_repository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/ConfidenceDispatchRunRepository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/DispatchAssignmentRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');

vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

describe('Dispatch Confidence Score Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';
    const runId = 'e31c1645-ba51-4656-8460-b051056110cb';

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: userId, email: 'admin@mindfleet.com' });
    });

    const validHeaders = {
        'authorization': 'Bearer valid-token',
        'x-tenant-id': tenantId
    };

    it('should return a confidence score via API', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(ConfidenceDispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId } as any);
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue(
            Array.from({ length: 10 }, (_, i) => ({ shop_id: `s-${i}`, quantity: 5 })) as any
        );
        vi.spyOn(DispatchAssignmentRepository.prototype, 'findByRunId').mockResolvedValue([
            { cluster_id: 'c-1', staff_profiles: { max_stops: 20 } },
            { cluster_id: 'c-2', staff_profiles: { max_stops: 20 } }
        ] as any);
        vi.spyOn(ConfidenceDispatchRunRepository.prototype, 'saveConfidenceScore').mockResolvedValue();

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/confidence_score',
            headers: validHeaders,
            payload: { dispatch_run_id: runId }
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.confidence_score).toBeGreaterThan(0);
        expect(data.components).toHaveProperty('route_density_score');
        expect(data.components).toHaveProperty('inventory_sufficiency_score');
        expect(data.components).toHaveProperty('staff_capacity_score');
    });

    it('should return 404 if dispatch run not found', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(ConfidenceDispatchRunRepository.prototype, 'findById').mockResolvedValue(null);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/confidence_score',
            headers: validHeaders,
            payload: { dispatch_run_id: 'non-existent-id' }
        });

        expect(res.statusCode).toBe(404);
        expect(res.json().error).toContain('not found');
    });

    it('should return 400 when dispatch_run_id is missing', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/confidence_score',
            headers: validHeaders,
            payload: {}
        });

        expect(res.statusCode).toBe(400);
    });
});
