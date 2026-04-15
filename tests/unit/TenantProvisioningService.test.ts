import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TenantProvisioningService } from '../../src/services/TenantProvisioningService';
import { UserRepository } from '../../src/repositories/UserRepository';
import { TenantRepository } from '../../src/repositories/TenantRepository';
import { MembershipRepository } from '../../src/repositories/MembershipRepository';
import { TenantSettingsRepository } from '../../src/repositories/TenantSettingsRepository';
import { UsageCounterRepository } from '../../src/repositories/UsageCounterRepository';
import { EventRepository } from '../../src/repositories/EventRepository';
import { supabase } from '../../src/lib/supabase';

// Mock Supabase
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
    create: vi.fn()
};
const mockMembershipRepo = {
    create: vi.fn()
};
const mockSettingsRepo = {
    create: vi.fn()
};
const mockUsageRepo = {
    create: vi.fn()
};
const mockEventRepo = {
    logEvent: vi.fn()
};

describe('TenantProvisioningService', () => {
    let service: TenantProvisioningService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TenantProvisioningService(
            mockUserRepo as any,
            mockTenantRepo as any,
            mockMembershipRepo as any,
            mockSettingsRepo as any,
            mockUsageRepo as any,
            mockEventRepo as any
        );
    });

    it('should successfully provision a new tenant', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockTenantRepo.create.mockResolvedValue({ id: 't1', name: 'Test Corp' });
        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: { id: 'auth-u1' } },
            error: null
        });
        mockUserRepo.create.mockResolvedValue({ id: 'u1', email: 'admin@test.com' });
        mockMembershipRepo.create.mockResolvedValue({ id: 'm1' });
        mockSettingsRepo.create.mockResolvedValue({});
        mockUsageRepo.create.mockResolvedValue({});

        const result = await service.provision({
            company_name: 'Test Corp',
            admin_email: 'admin@test.com',
            admin_name: 'Admin User'
        });

        expect(result.tenant.company_name).toBe('Test Corp');
        expect(result.admin_user.email).toBe('admin@test.com');
        expect(result.membership.role).toBe('owner');

        expect(mockTenantRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            name: 'Test Corp',
            status: 'ACTIVE'
        }));
        expect(mockMembershipRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            role: 'OWNER'
        }));
        expect(mockSettingsRepo.create).toHaveBeenCalled();
        expect(mockUsageRepo.create).toHaveBeenCalled();
        expect(mockEventRepo.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'TenantProvisioned',
            metadata: expect.objectContaining({
                company_name: 'Test Corp',
                admin_email: 'admin@test.com'
            })
        }));

    });

    it('should throw error if tenant creation fails', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockTenantRepo.create.mockImplementation(() => { throw new Error('DB Error'); });

        await expect(service.provision({
            company_name: 'Test Corp',
            admin_email: 'admin@test.com',
            admin_name: 'Admin User'
        })).rejects.toThrow('DB Error');
    });

    it('should throw error if membership creation fails', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockTenantRepo.create.mockResolvedValue({ id: 't1' });
        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: { id: 'u1' } },
            error: null
        });
        mockUserRepo.create.mockResolvedValue({ id: 'u1' });
        mockMembershipRepo.create.mockImplementation(() => { throw new Error('DB Error'); });

        await expect(service.provision({
            company_name: 'Test Corp',
            admin_email: 'admin@test.com',
            admin_name: 'Admin User'
        })).rejects.toThrow('DB Error');
    });

    it('should throw error if auth user create succeeds but userRepo.create fails', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockTenantRepo.create.mockResolvedValue({ id: 't1' });
        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: { id: 'u1' } },
            error: null
        });
        mockUserRepo.create.mockImplementation(() => { throw new Error('Repo Error'); });

        await expect(service.provision({
            company_name: 'Test Corp',
            admin_email: 'admin@test.com',
            admin_name: 'Admin User'
        })).rejects.toThrow('Repo Error');
    });

    it('should throw error if email already exists', async () => {
        mockUserRepo.findByEmail.mockResolvedValue({ id: 'existing' });

        await expect(service.provision({
            company_name: 'Test Corp',
            admin_email: 'existing@test.com',
            admin_name: 'Admin User'
        })).rejects.toThrow('already exists');
    });

    it('should throw error if auth user creation fails', async () => {
        mockUserRepo.findByEmail.mockResolvedValue(null);
        mockTenantRepo.create.mockResolvedValue({ id: 't1' });
        (supabase.auth.admin.createUser as any).mockResolvedValue({
            data: { user: null },
            error: { message: 'Auth failed' }
        });

        await expect(service.provision({
            company_name: 'Test Corp',
            admin_email: 'admin@test.com',
            admin_name: 'Admin User'
        })).rejects.toThrow('Auth failed');
    });
});
