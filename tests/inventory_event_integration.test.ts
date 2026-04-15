import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { InventoryBatchRepository } from '../src/repositories/InventoryBatchRepository';
import { EventRepository } from '../src/repositories/EventRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/InventoryBatchRepository');
vi.mock('../src/repositories/EventRepository');
vi.mock('../src/repositories/MembershipRepository');
vi.mock('../src/repositories/TenantRepository');
vi.mock('jsonwebtoken', () => ({ default: { verify: vi.fn() } }));
vi.mock('../src/lib/supabase', () => ({
    supabase: { 
        from: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis(),
        rpc: vi.fn().mockResolvedValue({ error: null }) 
    }
}));

describe('Inventory Event Logging Integration', () => {
    let app: any;
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    const userId = 'ab3897ba-c10f-4413-b206-5ffe833162b5';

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

    it('should log an adjustment event when inventory is adjusted', async () => {
        const batchId = 'b-1';
        const skuId = 's-1';
        
        // Mock finding batch
        vi.spyOn(InventoryBatchRepository.prototype, 'findById').mockResolvedValue({
            id: batchId,
            sku_id: skuId,
            remaining_quantity: 100
        } as any);

        const eventCreateSpy = vi.spyOn(EventRepository.prototype, 'log').mockResolvedValue({} as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/adjust',
            headers: validHeaders,
            payload: {
                batch_id: batchId,
                adjustment_quantity: -10,
                reason: 'reconciliation'
            }
        });

        expect(res.statusCode).toBe(200);
        
        // Wait a bit if it's fire-and-forget, but here it's awaited in the controller
        expect(eventCreateSpy).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'InventoryAdjusted',
            event_category: 'INVENTORY',
            metadata: expect.objectContaining({
                sku_id: skuId,
                adjustment_quantity: -10
            })
        }));
    });

    it('should handle adjustment causing negative inventory', async () => {
        vi.spyOn(InventoryBatchRepository.prototype, 'findById').mockResolvedValue({
            id: 'b-1',
            remaining_quantity: 5
        } as any);

        const res = await app.inject({
            method: 'POST',
            url: '/api/inventory/adjust',
            headers: validHeaders,
            payload: {
                batch_id: 'b-1',
                adjustment_quantity: -10,
                reason: 'error'
            }
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().error).toContain('negative inventory');
    });
});
