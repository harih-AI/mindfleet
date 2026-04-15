import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { createTenantContextMiddleware } from '../../src/middleware/tenantContextMiddleware';

// Mock Dependencies
vi.mock('jsonwebtoken');
vi.mock('../../src/lib/supabase', () => ({
    supabase: { rpc: vi.fn().mockResolvedValue({ error: null }) }
}));

const mockMembershipRepo = { findByUserId: vi.fn() };
const mockTenantRepo = { findById: vi.fn() };

describe('tenantContextMiddleware', () => {
    let mockRequest: any;
    let mockReply: any;
    let hook: any;

    beforeEach(() => {
        vi.clearAllMocks();
        mockRequest = {
            url: '/shops',
            method: 'GET',
            headers: {
                authorization: 'Bearer valid-token',
                'x-tenant-id': 't1'
            }
        };
        mockReply = {
            code: vi.fn().mockReturnThis(),
            send: vi.fn().mockReturnThis()
        };
        hook = createTenantContextMiddleware(mockMembershipRepo as any, mockTenantRepo as any);
    });

    it('should resolve context for a valid request', async () => {
        (jwt.verify as any).mockReturnValue({ user_id: 'u1', email: 'u1@test.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ tenant_id: 't1', role: 'ADMIN' }]);
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ACTIVE' });

        await hook(mockRequest, mockReply);

        expect(mockRequest.tenantContext).toEqual({
            user_id: 'u1',
            tenant_id: 't1',
            role: 'ADMIN',
            email: 'u1@test.com'
        });
    });

    it('should reject if X-Tenant-ID header is missing', async () => {
        delete mockRequest.headers['x-tenant-id'];
        (jwt.verify as any).mockReturnValue({ user_id: 'u1' });

        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(400);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ error: 'Bad Request' }));
    });

    it('should reject if user is not a member of the requested tenant', async () => {
        (jwt.verify as any).mockReturnValue({ user_id: 'u1', email: 'u1@test.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ tenant_id: 'other-tenant', role: 'ADMIN' }]);

        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(403);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ error: 'Forbidden' }));
    });

    it('should block write operations for SUSPENDED tenant', async () => {
        mockRequest.method = 'POST';
        (jwt.verify as any).mockReturnValue({ user_id: 'u1', email: 'u1@test.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ tenant_id: 't1', role: 'ADMIN' }]);
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'SUSPENDED' });

        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(403);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ message: 'Write operations are disabled.' }));
    });

    it('should block all access for ARCHIVED tenant', async () => {
        (jwt.verify as any).mockReturnValue({ user_id: 'u1', email: 'u1@test.com' });
        mockMembershipRepo.findByUserId.mockResolvedValue([{ tenant_id: 't1', role: 'ADMIN' }]);
        mockTenantRepo.findById.mockResolvedValue({ id: 't1', status: 'ARCHIVED' });

        await hook(mockRequest, mockReply);

        expect(mockReply.code).toHaveBeenCalledWith(403);
        expect(mockReply.send).toHaveBeenCalledWith(expect.objectContaining({ error: 'Tenant Archived' }));
    });
});
