import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { InventoryBatchRepository } from '../src/repositories/InventoryBatchRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/InventoryBatchRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');
vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

describe('Inventory Batch API Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
        (jwt.verify as any).mockReturnValue({ user_id: userId, email: 'admin@mindfleet.com' });
    });

    const validHeaders = {
        'authorization': 'Bearer token',
        'x-tenant-id': tenantId
    };

    it('should create an inventory batch via POST /inventory/batches', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        
        const mockBatch = {
            id: 'b-1',
            tenant_id: tenantId,
            warehouse_id: 'w-1',
            sku_id: 's-1',
            batch_number: 'BATCH-001',
            quantity: 500,
            remaining_quantity: 500,
            expiry_date: '2026-06-01',
            status: 'active'
        };

        vi.spyOn(InventoryBatchRepository.prototype, 'create').mockResolvedValue(mockBatch as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/batches',
            headers: validHeaders,
            payload: {
                warehouse_id: 'w-1',
                sku_id: 's-1',
                batch_number: 'BATCH-001',
                quantity: 500,
                expiry_date: '2026-06-01'
            }
        });

        if (res.statusCode !== 201) console.log('Response Payload:', res.payload);
        expect(res.statusCode).toBe(201);
        expect(res.json().batch_number).toBe('BATCH-001');
    });

    it('should consume inventory via POST /inventory/consume applying FIFO', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);

        const mockBatches = [
            { id: 'b-old', remaining_quantity: 100, expiry_date: '2026-06-01' },
            { id: 'b-new', remaining_quantity: 100, expiry_date: '2026-07-01' }
        ];

        vi.spyOn(InventoryBatchRepository.prototype, 'findFIFOAvailable').mockResolvedValue(mockBatches as any);
        vi.spyOn(InventoryBatchRepository.prototype, 'updateRemainingQuantity').mockResolvedValue(undefined as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/consume',
            headers: validHeaders,
            payload: {
                warehouse_id: 'w-1',
                sku_id: 's-1',
                quantity: 150
            }
        });

        expect(res.statusCode).toBe(200);
        const data = res.json();
        expect(data.allocations).toHaveLength(2);
        expect(data.allocations[0].batch_id).toBe('b-old');
        expect(data.allocations[0].allocated_quantity).toBe(100);
        expect(data.allocations[1].batch_id).toBe('b-new');
        expect(data.allocations[1].allocated_quantity).toBe(50);
    });

    it('should return 400 if tenant ID header is missing', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/batches',
            headers: { 'authorization': 'Bearer token' },
            payload: {}
        });
        expect(res.statusCode).toBe(400);
        expect(res.json().message).toContain('X-Tenant-ID');
    });

    it('should return 400 if batch creation fails in service', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(InventoryBatchRepository.prototype, 'create').mockRejectedValue(new Error('Service inner error'));

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/batches',
            headers: validHeaders,
            payload: { quantity: 100 }
        });
        expect(res.statusCode).toBe(400);
        expect(res.json().code).toBe('BATCH_CREATION_FAILED');
    });

    it('should return 400 if inventory consumption fails', async () => {
        vi.spyOn(MembershipRepository.prototype, 'findByUserId').mockResolvedValue([{ tenant_id: tenantId, role: 'ADMIN' }] as any);
        vi.spyOn(TenantRepository.prototype, 'findById').mockResolvedValue({ id: tenantId, status: 'ACTIVE' } as any);
        vi.spyOn(InventoryBatchRepository.prototype, 'findFIFOAvailable').mockRejectedValue(new Error('Service inner error'));

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/consume',
            headers: validHeaders,
            payload: { quantity: 100 }
        });
        expect(res.statusCode).toBe(400);
        expect(res.json().code).toBe('INVENTORY_ALLOCATION_FAILED');
    });
});
