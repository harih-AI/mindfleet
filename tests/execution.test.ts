import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { DispatchRunRepository } from '../src/repositories/dispatch_run_repository';
import { DispatchAssignmentRepository } from '../src/repositories/dispatch_assignment_repository';
import { DispatchStopRepository } from '../src/repositories/dispatch_stop_repository';
import { EventRepository } from '../src/repositories/EventRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

// Mock Repositories
vi.mock('../src/repositories/dispatch_run_repository');
vi.mock('../src/repositories/dispatch_assignment_repository');
vi.mock('../src/repositories/dispatch_stop_repository');
vi.mock('../src/repositories/EventRepository');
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

describe('Dispatch Execution Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';
    const runId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: userId, email: 'admin@mindfleet.com' });
    });

    const validHeaders = {
        'authorization': 'Bearer valid-token',
        'x-tenant-id': tenantId
    };

    it('should trigger dispatch execution via API successfully', async () => {
        // Mock Middleware
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        // Mock Service deps
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId, status: 'APPROVED', dispatch_date: '2026-03-20' } as any);
        vi.spyOn(DispatchRunRepository.prototype, 'startExecution').mockResolvedValue({ id: runId, status: 'executing', execution_started_at: new Date().toISOString() } as any);
        vi.spyOn(DispatchAssignmentRepository.prototype, 'activateByRunId').mockResolvedValue();
        vi.spyOn(DispatchStopRepository.prototype, 'activateByRunId').mockResolvedValue();
        vi.spyOn(EventRepository.prototype, 'log').mockResolvedValue();

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/execute`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(200);
        expect(res.json().status).toBe('executing');
    });

    it('should return 400 when run is not approved', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({ id: runId, status: 'PLANNED' } as any);

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/execute`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().error).toContain('must be APPROVED');
    });
});
