import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildApp } from '../src/app/app';
import jwt from 'jsonwebtoken';
import { DispatchRunRepository } from '../src/repositories/dispatch_run_repository';
import { DispatchLineItemRepository } from '../src/repositories/DispatchLineItemRepository';
import { SkuCatalogRepository } from '../src/repositories/SkuCatalogRepository';
import { InvoiceRepository } from '../src/repositories/InvoiceRepository';
import { MembershipRepository } from '../src/repositories/MembershipRepository';
import { TenantRepository } from '../src/repositories/TenantRepository';

vi.mock('../src/repositories/dispatch_run_repository');
vi.mock('../src/repositories/DispatchLineItemRepository');
vi.mock('../src/repositories/SkuCatalogRepository');
vi.mock('../src/repositories/InvoiceRepository');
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

describe('Invoice Generation Integration', () => {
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

    it('should generate invoices for a completed dispatch run', async () => {
        const runId = 'r-complete';
        
        // Mock finding run
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({
            id: runId,
            status: 'COMPLETED'
        } as any);

        // Mock line items
        vi.spyOn(DispatchLineItemRepository.prototype, 'findByRunId').mockResolvedValue([
            { sku_id: 'sku-1', quantity: 20, shop_id: 'shop-1' }
        ] as any);

        // Mock SKU price
        vi.spyOn(SkuCatalogRepository.prototype, 'findByIds').mockResolvedValue([
            { id: 'sku-1', unit_price: 10.5 }
        ] as any);

        // Mock sequence
        vi.spyOn(InvoiceRepository.prototype, 'getLatestSequence').mockResolvedValue(5);

        // Mock transactional persistent
        const createTransactionalSpy = vi.spyOn(InvoiceRepository.prototype, 'createTransactional').mockResolvedValue('inv-123');

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/generate-invoices`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(201);
        expect(res.json()).toEqual({
            dispatch_run_id: runId,
            invoices_generated: 1
        });

        expect(createTransactionalSpy).toHaveBeenCalledWith(
            tenantId,
            'shop-1',
            runId,
            expect.stringContaining('INV-' + tenantId + '-000006'),
            210, // 20 * 10.5
            expect.any(Array)
        );
    });

    it('should return 400 if dispatch run is not completed', async () => {
        const runId = 'r-executing';
        vi.spyOn(DispatchRunRepository.prototype, 'findById').mockResolvedValue({
            id: runId,
            status: 'executing'
        } as any);

        const res = await app.inject({
            method: 'POST',
            url: `/dispatch_runs/${runId}/generate-invoices`,
            headers: validHeaders
        });

        expect(res.statusCode).toBe(400);
        expect(res.json().code).toBe('INVOICE_GENERATION_FORBIDDEN');
    });
});
