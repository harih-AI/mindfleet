import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SignupService } from '../../src/services/SignupService';
import { supabase } from '../../src/lib/supabase';

vi.mock('../../src/lib/supabase', () => ({
    supabase: {
        auth: {
            admin: {
                createUser: vi.fn()
            }
        }
    }
}));

const mockUserRepo = {
    findByEmail: vi.fn(),
    create: vi.fn()
};

const mockTenantRepo = {
    findBySlug: vi.fn(),
    create: vi.fn()
};

const mockMembershipRepo = {
    create: vi.fn()
};

const mockEventRepo = {
    logEvent: vi.fn()
};

describe('SignupService', () => {
    let service: SignupService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new SignupService(
            mockUserRepo as any,
            mockTenantRepo as any,
            mockMembershipRepo as any,
            mockEventRepo as any
        );
    });

    it('should complete signup successfully', async () => {
        const input = {
            email: 'new@example.com',
            password: 'password123',
            full_name: 'New User',
            company_name: 'New Co',
            company_slug: 'new-co',
            plan_id: 'plan-id'
        };

        mockTenantRepo.findBySlug.mockResolvedValue(null);
        mockUserRepo.findByEmail.mockResolvedValue(null);

        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: { id: 'auth-id' } },
            error: null
        });

        mockUserRepo.create.mockResolvedValue({ id: 'auth-id', email: input.email });
        mockTenantRepo.create.mockResolvedValue({ id: 'tenant-id', name: input.company_name });
        mockMembershipRepo.create.mockResolvedValue({ id: 'mem-id' });
        mockEventRepo.logEvent.mockResolvedValue(undefined);

        const result = await service.signup(input);

        expect(result.user_id).toBe('auth-id');
        expect(result.tenant_id).toBe('tenant-id');
        expect(mockMembershipRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            role: 'OWNER',
            status: 'ACTIVE'
        }));
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantCreated',
            user_id: 'auth-id'
        }));

    });

    it('should throw if slug is taken', async () => {
        mockTenantRepo.findBySlug.mockResolvedValue({ id: 't1' });

        await expect(service.signup({ company_slug: 'taken' } as any))
            .rejects.toThrow('Company slug "taken" is already taken');
    });

    it('should throw if email exists', async () => {
        mockTenantRepo.findBySlug.mockResolvedValue(null);
        mockUserRepo.findByEmail.mockResolvedValue({ id: 'u1' });

        await expect(service.signup({ email: 'exists@test.com' } as any))
            .rejects.toThrow('User with email "exists@test.com" already exists');
    });

    it('should throw if auth creation fails', async () => {
        mockTenantRepo.findBySlug.mockResolvedValue(null);
        mockUserRepo.findByEmail.mockResolvedValue(null);

        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: null },
            error: { message: 'Auth failed' }
        });

        await expect(service.signup({ email: 'test@test.com', password: 'p' } as any))
            .rejects.toThrow('Auth failed');
    });
});
