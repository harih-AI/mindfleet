import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { DispatchRunRepository } from '../src/repositories/dispatch_run_repository';
import { ShopRepository } from '../src/repositories/ShopRepository';
import { ShopCadenceRepository } from '../src/repositories/ShopCadenceRepository';
import { CreditLimitRepository } from '../src/repositories/CreditLimitRepository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { SkuCatalogRepository } from '../src/repositories/SkuCatalogRepository';
import { StaffRepository } from '../src/repositories/StaffRepository';
import { DispatchAssignmentRepository } from '../src/repositories/dispatch_assignment_repository';
import { DispatchStopRepository } from '../src/repositories/dispatch_stop_repository';
import { ConfidenceDispatchRunRepository } from '../src/repositories/ConfidenceDispatchRunRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock all repositories
vi.mock('../src/repositories/dispatch_run_repository');
vi.mock('../src/repositories/ShopRepository');
vi.mock('../src/repositories/ShopCadenceRepository');
vi.mock('../src/repositories/CreditLimitRepository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/SkuCatalogRepository');
vi.mock('../src/repositories/StaffRepository');
vi.mock('../src/repositories/dispatch_assignment_repository');
vi.mock('../src/repositories/dispatch_stop_repository');
vi.mock('../src/repositories/ConfidenceDispatchRunRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');

vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

describe('Dispatch Planning Integration', () => {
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

    it('should generate a dispatch draft via API', async () => {
        // Mock Auth
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Pipeline dependencies
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId, dispatch_date: '2026-03-15' } as any);
        vi.spyOn(ShopRepository.prototype, 'findByTenantId').mockResolvedValue([{ id: 's1', status: 'active', geo_lat: 12.9, geo_lng: 80.2 }] as any);
        vi.spyOn(ShopRepository.prototype, 'findByIds').mockResolvedValue([{ id: 's1', status: 'active', geo_lat: 12.9, geo_lng: 80.2 }] as any);
        vi.spyOn(ShopCadenceRepository.prototype, 'findByTenantId').mockResolvedValue([{ shop_id: 's1', cadence_type: 'daily' }] as any);
        vi.spyOn(CreditLimitRepository.prototype, 'findByTenantId').mockResolvedValue([]);
        vi.spyOn(SkuCatalogRepository.prototype, 'findActiveByTenantId').mockResolvedValue([{ id: 'sku1', default_dispatch_qty: 10 }] as any);
        vi.spyOn(StaffRepository.prototype, 'findActiveDeliveryStaff').mockResolvedValue([{ id: 'st1', max_stops: 20 }] as any);
        
        vi.spyOn(DispatchLineItemRepository.prototype, 'deleteByRunId').mockResolvedValue(undefined);
        vi.spyOn(DispatchLineItemRepository.prototype, 'createMany').mockResolvedValue(undefined);
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([{ shop_id: 's1', quantity: 10 }] as any);

        vi.spyOn(DispatchRunRepository.prototype, 'findByDate').mockResolvedValue({ id: runId, dispatch_version: 1 } as any);
        vi.spyOn(DispatchAssignmentRepository.prototype, 'createMany').mockResolvedValue([{ id: 'a1' }] as any);
        vi.spyOn(DispatchStopRepository.prototype, 'createMany').mockResolvedValue(undefined);
        vi.spyOn(DispatchAssignmentRepository.prototype, 'deleteByRunId').mockResolvedValue(undefined);
        vi.spyOn(DispatchStopRepository.prototype, 'deleteByRunId').mockResolvedValue(undefined);
        vi.spyOn(DispatchAssignmentRepository.prototype, 'findByRunId').mockResolvedValue([{ cluster_id: 'c1' }] as any);
        vi.spyOn(ConfidenceDispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId } as any);
        vi.spyOn(ConfidenceDispatchRunRepository.prototype, 'saveConfidenceScore').mockResolvedValue(undefined);

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/plan`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.status).toBe('draft');
        expect(data.shops_planned).toBeGreaterThan(0);
        expect(data.staff_assigned).toBeGreaterThan(0);
        expect(data.confidence_score).toBeDefined();
    });

    it('should return 400 if planning fails (e.g. no eligible shops)', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId, dispatch_date: '2026-03-15' } as any);
        vi.spyOn(ShopRepository.prototype, 'findByTenantId').mockResolvedValue([]);

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/plan`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().code).toBe('PLANNING_FAILED');
    });
});
