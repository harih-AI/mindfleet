import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { DispatchRunRepository } from '../src/repositories/dispatch_run_repository';
import { DispatchAssignmentRepository } from '../src/repositories/dispatch_assignment_repository';
import { DispatchStopRepository } from '../src/repositories/dispatch_stop_repository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/dispatch_run_repository');
vi.mock('../src/repositories/dispatch_assignment_repository');
vi.mock('../src/repositories/dispatch_stop_repository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');
vi.mock('../src/lib/supabase', () => ({
    supabase: {
        rpc: vi.fn().mockResolvedValue({ error: null })
    }
}));

// Mock JWT
vi.mock('jsonwebtoken', () => ({
    default: {
        verify: vi.fn()
    }
}));

describe('Draft Persistence Integration', () => {
    let app: any;

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: 'ab3897ba-c10f-4413-b206-5ffe833162b5', email: 'dany@dragons.com' });
    });

    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const validHeaders = {
        'authorization': 'Bearer valid-token',
        'x-tenant-id': tenantId
    };

    it('should save a hierarchical draft via API successfully', async () => {
        // 1. Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'OWNER' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // 2. Mock Service logic via Repos
        vi.spyOn(DispatchRunRepository.prototype, 'findByDate').mockResolvedValue(null);
        vi.spyOn(DispatchRunRepository.prototype, 'create').mockResolvedValue({ id: 'ab3897ba-c10f-4413-b206-5ffe833162b5', tenant_id: tenantId, dispatch_version: 1 } as any);
        vi.spyOn(DispatchAssignmentRepository.prototype, 'deleteByRunId').mockResolvedValue();
        vi.spyOn(DispatchAssignmentRepository.prototype, 'createMany').mockResolvedValue([{ id: 'as-uuid' }] as any);
        vi.spyOn(DispatchStopRepository.prototype, 'deleteByRunId').mockResolvedValue();
        vi.spyOn(DispatchStopRepository.prototype, 'createMany').mockResolvedValue();

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/draft',
            headers: validHeaders,
            payload: {
                dispatch_date: '2026-03-12',
                assignments: [
                    { 
                        staff_id: 'ab3897ba-c10f-4413-b206-5ffe833162b5',
                        stops: [{ shop_id: 'ab3897ba-c10f-4413-b206-5ffe833162b5', stop_order: 1 }]
                    }
                ]
            }
        });

        expect(res.statusCode).toBe(200);
        expect(res.json().message).toBe('Dispatch draft saved successfully');
    });

    it('should return 400 on malformed hierarchical payload', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'OWNER' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/dispatch_runs/draft',
            headers: validHeaders,
            payload: {
                dispatch_date: '2026-03-12',
                assignments: [{ staff_id: 'invalid-uuid', stops: [] }]
            }
        });
        expect(res.statusCode).toBe(400);
        expect(res.json().error).toBe('Validation Error');
    });
});
