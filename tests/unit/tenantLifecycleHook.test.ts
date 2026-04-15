import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createTenantLifecycleHook } from '../../src/hooks/tenantLifecycleHook';

describe('tenantLifecycleHook', () => {
    let mockTenantRepo: any;
    let mockRequest: any;
    let mockReply: any;

    beforeEach(() => {
        vi.clearAllMocks();
        mockTenantRepo = { findById: vi.fn() };
        mockRequest = {
            headers: {},
            params: {},
            method: 'GET',
            url: '/some-api'
        };
        mockReply = {
            code: vi.fn().mockReturnThis(),
            send: vi.fn().mockReturnThis()
        };
    });

    it('should skip if no tenant_id provided (e.g. /health)', async () => {
        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);
        expect(mockTenantRepo.findById).not.toHaveBeenCalled();
        expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should allow full access for ACTIVE tenant', async () => {
        mockRequest.headers['x-tenant-id'] = 't1';
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ACTIVE' });

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should block all access for ARCHIVED tenant', async () => {
        mockRequest.headers['x-tenant-id'] = 't1';
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ARCHIVED' });

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(403);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ error: 'Tenant Archived' }));
    });

    it('should allow GET access for SUSPENDED tenant', async () => {
        mockRequest.headers['x-tenant-id'] = 't1';
        mockRequest.method = 'GET';
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'SUSPENDED' });

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should block POST write for SUSPENDED tenant', async () => {
        mockRequest.headers['x-tenant-id'] = 't1';
        mockRequest.method = 'POST';
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'SUSPENDED' });

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(403);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ error: 'Tenant Suspended' }));
    });

    it('should return 404 if tenant not found', async () => {
        mockRequest.headers['x-tenant-id'] = 'unknown';
        mockTenantRepo.findById.mockResolvedValue(null);

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(404);
    });

    it('should also read tenant_id from URL params', async () => {
        mockRequest.params = { tenant_id: 't2' };
        mockTenantRepo.findById.mockResolvedValue({ id: 't2', status: 'ACTIVE' });

        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockTenantRepo.findById).toHaveBeenCalledWith('t2');
        expect(mockReply.send).not.toHaveBeenCalled();
    });

    it('should exempt lifecycle routes even if tenant is SUSPENDED', async () => {
        mockRequest.headers['x-tenant-id'] = 't1';
        mockRequest.method = 'POST';
        mockRequest.url = '/tenants/t1/activate';
        // Status fetch won't even happen because it hits the exemption return
        
        const hook = createTenantLifecycleHook(mockTenantRepo);
        await hook(mockRequest, mockReply);

        expect(mockReply.code).not.toHaveBeenCalledWith(403);
        expect(mockTenantRepo.findById).not.toHaveBeenCalled();
    });
});
