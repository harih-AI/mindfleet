import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/AuthService';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

vi.mock('bcrypt');
vi.mock('jsonwebtoken');

const mockUserRepo = { findByEmail: vi.fn(), findById: vi.fn() };
const mockMembershipRepo = { findByUserId: vi.fn() };
const mockStaffRepo = { findByTenantAndUserId: vi.fn() };
const mockEventRepo = { logEvent: vi.fn() };

describe('AuthService', () => {
    let service: AuthService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AuthService(
            mockUserRepo as any,
            mockMembershipRepo as any,
            mockStaffRepo as any,
            mockEventRepo as any
        );
    });

    it('should login successfully and return token and memberships', async () => {
        const fakeUser = { id: 'u1', email: 'test@example.com', password_hash: '$hashed' };
        mockUserRepo.findByEmail.mockResolvedValue(fakeUser);
        vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
        mockMembershipRepo.findByUserId.mockResolvedValue([{ tenant_id: 't1', role: 'ADMIN', id: 'm1', user_id: 'u1', status: 'ACTIVE', created_at: '', updated_at: '' }]);
        vi.mocked(jwt.sign).mockReturnValue('mock_token' as never);
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        const result = await service.login('test@example.com', 'password');

        expect(result.token).toBe('mock_token');
        expect(result.user.email).toBe('test@example.com');
        expect((result.user as any).password_hash).toBeUndefined();
        expect(result.memberships).toHaveLength(1);
        expect(result.memberships[0].role).toBe('ADMIN');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({ event_type: 'UserLoginSuccess' }));
    });

    it('should throw on invalid password', async () => {
        mockUserRepo.findByEmail.mockResolvedValue({ id: 'u1', email: 'test@example.com', password_hash: '$hash' });
        vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        await expect(service.login('test@example.com', 'wrong')).rejects.toThrow('Invalid credentials');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({ event_type: 'UserLoginFailed' }));
    });

    it('should throw when user not found', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        await expect(service.login('missing@example.com', 'pass')).rejects.toThrow('Invalid credentials');
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'UserLoginFailed',
            metadata: expect.objectContaining({ reason: 'user_not_found' })
        }));
    });

    it('should return empty memberships array if user has no memberships', async () => {
        const fakeUser = { id: 'u1', email: 'test@example.com', password_hash: '$hash' };
        mockUserRepo.findByEmail.mockResolvedValue(fakeUser);
        vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
        mockMembershipRepo.findByUserId.mockResolvedValue([]);
        vi.mocked(jwt.sign).mockReturnValue('token123' as never);
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        const result = await service.login('test@example.com', 'pass');

        expect(result.memberships).toEqual([]);
    });

    it('verifyToken should return payload for valid token', () => {
        const fakePayload = { user_id: 'u1', email: 'test@example.com' };
        vi.mocked(jwt.verify).mockReturnValue(fakePayload as never);

        const result = service.verifyToken('validtoken');
        expect(result.user_id).toBe('u1');
    });

    it('verifyToken should throw for invalid token', () => {
        vi.mocked(jwt.verify).mockImplementation(() => { throw new Error('invalid'); });

        expect(() => service.verifyToken('badtoken')).toThrow('Invalid or expired token');
    });

    it('should handle multi-tenant user: log with first tenant id', async () => {
        const fakeUser = { id: 'u1', email: 'multi@example.com', password_hash: '$hash' };
        mockUserRepo.findByEmail.mockResolvedValue(fakeUser);
        vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
        mockMembershipRepo.findByUserId.mockResolvedValue([
            { tenant_id: 'tenant-a', role: 'ADMIN', id: 'm1', user_id: 'u1', status: 'ACTIVE', created_at: '', updated_at: '' },
            { tenant_id: 'tenant-b', role: 'STAFF', id: 'm2', user_id: 'u1', status: 'ACTIVE', created_at: '', updated_at: '' }
        ]);
        vi.mocked(jwt.sign).mockReturnValue('multitoken' as never);
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        const result = await service.login('multi@example.com', 'pass');

        expect(result.memberships).toHaveLength(2);
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            tenant_id: 'tenant-a',
            user_id: 'u1'
        }));
    });
});
