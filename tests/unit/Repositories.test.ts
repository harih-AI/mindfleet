import { describe, it, expect, vi, beforeEach } from 'vitest';
import { supabase } from '../../src/lib/supabase';
import { TenantRepository } from '../../src/repositories/TenantRepository';
import { MembershipRepository } from '../../src/repositories/MembershipRepository';
import { StaffRepository } from '../../src/repositories/StaffRepository';
import { UserRepository } from '../../src/repositories/UserRepository';
import { EventRepository } from '../../src/repositories/EventRepository';

const { fromMock } = vi.hoisted(() => ({
    fromMock: vi.fn(),
}));

vi.mock('../../src/lib/supabase', () => ({
    supabase: {
        from: fromMock,
    },
}));

describe('Repositories', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const setupChain = (data: any, error: any = null) => {
        const chain = {
            select: vi.fn().mockReturnThis(),
            insert: vi.fn().mockReturnThis(),
            delete: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data, error }),
            then: (resolve: any) => resolve({ data, error }),
        };
        fromMock.mockReturnValue(chain);
        return chain;
    };

    describe('TenantRepository', () => {
        it('should find tenant by id', async () => {
            setupChain({ id: 't1', name: 'Tenant 1' });
            const repo = new TenantRepository();
            const result = await repo.findById('t1');
            expect(result?.id).toBe('t1');
        });

        it('should return null if tenant not found', async () => {
            setupChain(null, { message: 'Not found' });
            const repo = new TenantRepository();
            const result = await repo.findById('t1');
            expect(result).toBeNull();
        });

        it('should get settings', async () => {
            setupChain({ tenant_id: 't1', settings: {} });
            const repo = new TenantRepository();
            const result = await repo.getSettings('t1');
            expect(result?.tenant_id).toBe('t1');
        });

        it('should return null on settings error', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new TenantRepository();
            const result = await repo.getSettings('t1');
            expect(result).toBeNull();
        });
    });

    describe('MembershipRepository', () => {
        it('should find by user id', async () => {
            setupChain([{ id: 'm1' }]);
            const repo = new MembershipRepository();
            const result = await repo.findByUserId('u1');
            expect(result[0].id).toBe('m1');
        });

        it('should return empty array on findByUserId error', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new MembershipRepository();
            const result = await repo.findByUserId('u1');
            expect(result).toEqual([]);
        });

        it('should find by tenant id', async () => {
            setupChain([{ id: 'm1' }]);
            const repo = new MembershipRepository();
            const result = await repo.findByTenantId('t1');
            expect(result[0].id).toBe('m1');
        });

        it('should return empty array on findByTenantId error', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new MembershipRepository();
            const result = await repo.findByTenantId('t1');
            expect(result).toEqual([]);
        });

        it('should find specific membership', async () => {
            setupChain({ id: 'm1' });
            const repo = new MembershipRepository();
            const result = await repo.findMembership('t1', 'u1');
            expect(result?.id).toBe('m1');
        });

        it('should create membership', async () => {
            setupChain({ id: 'm2' });
            const repo = new MembershipRepository();
            const result = await repo.create({ user_id: 'u1' });
            expect(result?.id).toBe('m2');
        });

        it('should throw error on failed create', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new MembershipRepository();
            await expect(repo.create({})).rejects.toThrow();
        });

        it('should delete membership', async () => {
            setupChain(null);
            const repo = new MembershipRepository();
            await repo.delete('m1');
            expect(fromMock).toHaveBeenCalledWith('tenant_memberships');
        });

        it('should throw error on delete failure', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new MembershipRepository();
            await expect(repo.delete('m1')).rejects.toThrow();
        });
    });

    describe('StaffRepository', () => {
        it('should find profile', async () => {
            setupChain({ id: 's1' });
            const repo = new StaffRepository();
            const result = await repo.findByTenantAndUserId('t1', 'u1');
            expect(result?.id).toBe('s1');
        });

        it('should return null on profile find failure', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new StaffRepository();
            const result = await repo.findByTenantAndUserId('t1', 'u1');
            expect(result).toBeNull();
        });

        it('should create profile', async () => {
            setupChain({ id: 's2' });
            const repo = new StaffRepository();
            const result = await repo.create({ 
                tenant_id: 't1', 
                staff_code: 'S001', 
                full_name: 'Staff One', 
                role: 'delivery_staff', 
                status: 'ACTIVE', 
                max_stops: 20, 
                user_id: 'u1' 
            } as any);
            expect(result?.id).toBe('s2');
        });

        it('should throw error on profile create failure', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new StaffRepository();
            await expect(repo.create({})).rejects.toThrow();
        });
    });

    describe('UserRepository', () => {
        it('should find user', async () => {
            setupChain({ id: 'u1' });
            const repo = new UserRepository();
            const result = await repo.findById('u1');
            expect(result?.id).toBe('u1');
        });

        it('should return null findById error', async () => {
            setupChain(null, { message: 'Error' });
            const repo = new UserRepository();
            const result = await repo.findById('u1');
            expect(result).toBeNull();
        });
    });

    describe('EventRepository', () => {
        it('should log event', async () => {
            setupChain(null);
            const repo = new EventRepository();
            await repo.log({ 
                tenant_id: 't1', 
                user_id: 'u1', 
                event_type: 'test', 
                event_category: 'SYSTEM', 
                metadata: {} 
            });
            expect(fromMock).toHaveBeenCalledWith('event_journal');
        });

        it('should log error to console on failure', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            setupChain(null, { message: 'DB Error' });
            const repo = new EventRepository();
            await repo.log({ 
                tenant_id: 't1', 
                user_id: 'u1', 
                event_type: 'test', 
                event_category: 'SYSTEM', 
                metadata: {} 
            });
            expect(consoleSpy).toHaveBeenCalledWith('[AuditLog Error] Failed to write to event_journal:', 'DB Error');
        });
    });
});

