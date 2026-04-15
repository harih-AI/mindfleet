import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { InventoryAllocationRepository } from '../src/repositories/InventoryAllocationRepository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/InventoryAllocationRepository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');
vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

describe('FIFO Allocation API Integration', () => {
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

    it('should successfully trigger FIFO allocation for a dispatch run', async () => {
        // Mock demand
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([
            { sku_id: 's-1', quantity: 100 }
        ] as any);

        // Mock RPC response
        const mockAllocations = [
            { id: 'a-1', sku_id: 's-1', batch_id: 'b-old', allocated_quantity: 40 },
            { id: 'a-2', sku_id: 's-1', batch_id: 'b-new', allocated_quantity: 60 }
        ];
        vi.spyOn(InventoryAllocationRepository.prototype, 'executeFifoAllocation').mockResolvedValue(mockAllocations as any);

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/allocate`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.dispatch_run_id).toBe(runId);
        expect(data.total_allocations).toBe(2);
        expect(data.allocations[0].batch_id).toBe('b-old');
    });

    it('should return 400 if allocation fails (e.g., insufficient inventory)', async () => {
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([{ sku_id: 's-1', quantity: 9999 }] as any);
        vi.spyOn(InventoryAllocationRepository.prototype, 'executeFifoAllocation').mockRejectedValue(new Error('Insufficient inventory'));

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/allocate`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().code).toBe('INVENTORY_ALLOCATION_FAILED');
        expect(res.json().error).toContain('Insufficient inventory');
    });
});
