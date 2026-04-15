import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildApp } from '../src/app/app';
import { TenantService } from '../src/services/TenantService';
import { MembershipService } from '../src/services/MembershipService';
import { StaffService } from '../src/services/StaffService';
import { IdentityService } from '../src/services/IdentityService';
import { SignupService } from '../src/services/SignupService';
import { AuthService } from '../src/services/AuthService';
import { OnboardingService } from '../src/services/OnboardingService';

// Mock the service modules
vi.mock('../src/services/TenantService');
vi.mock('../src/services/MembershipService');
vi.mock('../src/services/StaffService');
vi.mock('../src/services/IdentityService');
vi.mock('../src/services/SignupService');
vi.mock('../src/services/AuthService');
vi.mock('../src/services/OnboardingService');
vi.mock('../src/services/dispatch_run_service');

vi.mock('../src/middleware/tenantContextMiddleware', () => ({
    tenantContextMiddleware: async (request: any, reply: any) => {
        const authHeader = request.headers['authorization'];
        const xUserId = request.headers['x-user-id'];
        
        if (authHeader?.includes('invalid-token')) {
            return; // Simulate invalid token (no context set)
        }

        if (authHeader || xUserId) {
            request.tenantContext = {
                user_id: xUserId || 'u1',
                tenant_id: request.headers['x-tenant-id'] || 't1',
                role: request.headers['x-user-role'] || 'ADMIN',
                email: 'test@example.com'
            };
        }
    }
}));

describe('API Integration (Mocked Services)', () => {
    let app: any;

    beforeEach(async () => {
        vi.clearAllMocks();
        app = await buildApp();
    });

    describe('Signup APIs', () => {
        it('POST /signup should return 201 on success', async () => {
            const mockResult = { tenant_id: 't1', user_id: 'u1', message: 'Success' };
            vi.spyOn(SignupService.prototype, 'signup').mockResolvedValue(mockResult as any);

            const res = await app.inject({
                method: 'POST',
                url: '/api/signup',
                payload: {
                    email: 'test@example.com',
                    password: 'password123',
                    full_name: 'Test User',
                    company_name: 'Test Co',
                    company_slug: 'test-co',
                    plan_id: '00000000-0000-0000-0000-000000000000'
                }
            });

            expect(res.statusCode).toBe(201);
            expect(res.json().tenant_id).toBe('t1');
        });

        it('POST /signup should return 400 on validation error', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/api/signup',
                payload: { email: 'invalid' }
            });
            expect(res.statusCode).toBe(400);
        });

        it('POST /signup should return 409 if company exists', async () => {
            vi.spyOn(SignupService.prototype, 'signup').mockRejectedValue(new Error('Company slug "taken" is already taken'));
            const res = await app.inject({
                method: 'POST',
                url: '/api/signup',
                payload: {
                    email: 'test@example.com',
                    password: 'password123',
                    full_name: 'Test',
                    company_name: 'Test',
                    company_slug: 'taken',
                    plan_id: '00000000-0000-0000-0000-000000000000'
                }
            });
            expect(res.statusCode).toBe(409);
        });
    });

    describe('Auth APIs', () => {
        it('POST /login should return 200 on success', async () => {
            const mockRes = { token: 'jwt', user: { id: 'u1' }, memberships: [] };
            vi.spyOn(AuthService.prototype, 'login').mockResolvedValue(mockRes as any);

            const res = await app.inject({
                method: 'POST',
                url: '/api/login',
                payload: { email: 'test@test.com', password: 'pass' }
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().token).toBe('jwt');
        });

        it('POST /login should return 401 on failure', async () => {
            vi.spyOn(AuthService.prototype, 'login').mockRejectedValue(new Error('Invalid credentials'));
            const res = await app.inject({
                method: 'POST',
                url: '/api/login',
                payload: { email: 'test@test.com', password: 'wrong' }
            });
            expect(res.statusCode).toBe(401);
        });
    });

    describe('Tenant APIs', () => {
        it('GET /tenants/:id should return tenant', async () => {
            const mockTenant = { id: 't1', name: 'Tenant 1' };
            vi.spyOn(TenantService.prototype, 'getTenant').mockResolvedValue(mockTenant as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/tenants/t1'
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().id).toBe('t1');
        });

        it('GET /tenants/:id should return 404 on failure', async () => {
            vi.spyOn(TenantService.prototype, 'getTenant').mockRejectedValue(new Error('Not found'));
            const res = await app.inject({ method: 'GET', url: '/api/tenants/t1' });
            expect(res.statusCode).toBe(404);
        });

        it('GET /tenants/:id/settings should return settings', async () => {
            const mockSettings = { tenant_id: 't1', settings: {} };
            vi.spyOn(TenantService.prototype, 'getTenantSettings').mockResolvedValue(mockSettings as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/tenants/t1/settings'
            });

            expect(res.statusCode).toBe(200);
        });

        it('GET /tenants/:id/settings should return 404 on failure', async () => {
            vi.spyOn(TenantService.prototype, 'getTenantSettings').mockRejectedValue(new Error('Not found'));
            const res = await app.inject({ method: 'GET', url: '/api/tenants/t1/settings' });
            expect(res.statusCode).toBe(404);
        });
    });

    describe('Membership APIs', () => {
        it('GET /users/:user_id/tenants should return memberships', async () => {
            vi.spyOn(MembershipService.prototype, 'getUserTenants').mockResolvedValue([{ id: 'm1' }] as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/users/u1/tenants'
            });

            expect(res.statusCode).toBe(200);
            expect(res.json()).toHaveLength(1);
        });

        it('GET /tenants/:tenant_id/members should return members', async () => {
            vi.spyOn(MembershipService.prototype, 'getTenantMembers').mockResolvedValue([{ id: 'm1' }] as any);
            const res = await app.inject({ method: 'GET', url: '/api/tenants/t1/members' });
            expect(res.statusCode).toBe(200);
        });

        it('POST /tenants/:tenant_id/members should add member', async () => {
            vi.spyOn(MembershipService.prototype, 'addMember').mockResolvedValue({ id: 'm1' } as any);

            const res = await app.inject({
                method: 'POST',
                url: '/api/tenants/t1/members',
                payload: { user_id: '123e4567-e89b-12d3-a456-426614174000', role: 'ADMIN' }
            });

            expect(res.statusCode).toBe(201);
        });

        it('POST /tenants/:tenant_id/members should return 400 on error', async () => {
            vi.spyOn(MembershipService.prototype, 'addMember').mockRejectedValue(new Error('Error'));
            const res = await app.inject({
                method: 'POST',
                url: '/api/tenants/t1/members',
                payload: { user_id: '123e4567-e89b-12d3-a456-426614174000', role: 'ADMIN' }
            });
            expect(res.statusCode).toBe(400);
        });

        it('DELETE /tenants/:tenant_id/members/:id should return 204', async () => {
            vi.spyOn(MembershipService.prototype, 'removeMember').mockResolvedValue(undefined);

            const res = await app.inject({
                method: 'DELETE',
                url: '/api/tenants/t1/members/m1'
            });

            expect(res.statusCode).toBe(204);
        });

        it('DELETE /tenants/:tenant_id/members/:id should return 400 on error', async () => {
            vi.spyOn(MembershipService.prototype, 'removeMember').mockRejectedValue(new Error('Error'));
            const res = await app.inject({ method: 'DELETE', url: '/api/tenants/t1/members/m1' });
            expect(res.statusCode).toBe(400);
        });
    });

    describe('Staff APIs', () => {
        it('GET /tenants/:tenant_id/staff/:user_id should return 200', async () => {
            vi.spyOn(StaffService.prototype, 'getProfile').mockResolvedValue({ id: 's1' } as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/tenants/t1/staff/u1'
            });

            expect(res.statusCode).toBe(200);
        });

        it('GET /tenants/:tenant_id/staff/:user_id should return 404 on not found', async () => {
            vi.spyOn(StaffService.prototype, 'getProfile').mockRejectedValue(new Error('Not found'));
            const res = await app.inject({ method: 'GET', url: '/api/tenants/t1/staff/u1' });
            expect(res.statusCode).toBe(404);
        });

        it('POST /tenants/:tenant_id/staff should return 201', async () => {
            vi.spyOn(StaffService.prototype, 'createProfile').mockResolvedValue({ id: 's1' } as any);

            const res = await app.inject({
                method: 'POST',
                url: '/api/tenants/t1/staff',
                payload: {
                    user_id: '123e4567-e89b-12d3-a456-426614174000',
                    staff_code: 'SC001',
                    full_name: 'John Doe'
                }
            });

            expect(res.statusCode).toBe(201);
        });

        it('POST /tenants/:tenant_id/staff should return 400 on error', async () => {
            vi.spyOn(StaffService.prototype, 'createProfile').mockRejectedValue(new Error('Error'));
            const res = await app.inject({
                method: 'POST',
                url: '/api/tenants/t1/staff',
                payload: { user_id: '123e4567-e89b-12d3-a456-426614174000', staff_code: 'SC001', full_name: 'John Doe' }
            });
            expect(res.statusCode).toBe(400);
        });
    });

    describe('Identity APIs', () => {
        it('GET /me should return identity with JWT', async () => {
            const mockPayload = { user_id: 'u1', email: 'test@test.com' };
            const mockResult = { user: { id: 'u1', email: 'test@test.com' }, tenant: { id: 't1' } };

            vi.spyOn(AuthService.prototype, 'verifyToken').mockReturnValue(mockPayload as any);
            vi.spyOn(IdentityService.prototype, 'resolveIdentity').mockResolvedValue(mockResult as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/me',
                headers: { 'authorization': 'Bearer valid-jwt' }
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().user.id).toBe('u1');
        });

        it('GET /me should return 200 on invalid token', async () => {
            vi.spyOn(AuthService.prototype, 'verifyToken').mockImplementation(() => { throw new Error('invalid'); });
            const res = await app.inject({
                method: 'GET',
                url: '/api/me',
                headers: { 'authorization': 'Bearer invalid-token' }
            });
            expect(res.statusCode).toBe(200);
            expect(res.json().authenticated).toBe(false);
        });

        it('GET /identity/me should return identity with header', async () => {
            const mockResult = { user: { id: 'u1' }, tenant: { id: 't1' } };
            vi.spyOn(IdentityService.prototype, 'resolveIdentity').mockResolvedValue(mockResult as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/identity/me',
                headers: { 'x-user-id': 'u1' }
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().user.id).toBe('u1');
        });

        it('GET /identity/me should return 200 if header missing', async () => {
            const res = await app.inject({
                method: 'GET',
                url: '/api/identity/me'
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().authenticated).toBe(false);
        });

        it('GET /identity/me should return 400 if service throws', async () => {
            vi.spyOn(IdentityService.prototype, 'resolveIdentity').mockRejectedValue(new Error('User not found'));

            const res = await app.inject({
                method: 'GET',
                url: '/api/identity/me',
                headers: { 'x-user-id': 'u1' }
            });

            expect(res.statusCode).toBe(400);
        });
    });


    describe('Onboarding APIs', () => {
        it('GET /onboarding/state should return state', async () => {
            const mockState = {
                step: 1,
                completed: false,
                sessionStartedAt: '2026-03-22T00:00:00Z',
                stepStartedAt: null,
                profile: { 
                    business_name: 'Acme Corp', 
                    company_slug: 'acme-corp',
                    industry_type: 'Dairy', 
                    warehouse_location: 'Chennai',
                    shops: 200, 
                    staff: 4, 
                    vehicles: 2, 
                    daily_capacity: 400
                },
                network: null,
                inventory: null,
                resources: null,
                simulation: null,
                lastSyncedAt: '2026-03-22T10:00:00Z',
                hydrationStatus: 'hydrated',
                syncStatus: 'saved'
            };
            vi.spyOn(OnboardingService.prototype, 'getOnboardingState').mockResolvedValue(mockState as any);

            const res = await app.inject({
                method: 'GET',
                url: '/api/onboarding/state',
                headers: {
                    'x-tenant-id': 't1',
                    'x-user-id': 'u1'
                }
            });

            expect(res.statusCode).toBe(200);
            const data = res.json();
            expect(data.onboarding).toBeDefined();
            expect(data.onboarding.step).toBe(1);
            expect(data.onboarding.profile.business_name).toBe('Acme Corp');
            expect(data.onboarding.profile.shops).toBe(200);
            expect(data.onboarding.profile.staff).toBe(4);
        });

        it('PATCH /onboarding/state should update profile and return state', async () => {
            const mockUpdatedState = {
                onboarding: {
                    step: 2,
                    profile: { business_name: 'Acme New' }
                }
            };
            vi.spyOn(OnboardingService.prototype, 'patchOnboardingState').mockResolvedValue(mockUpdatedState.onboarding as any);

            const res = await app.inject({
                method: 'PATCH',
                url: '/api/onboarding/state',
                headers: {
                    'x-tenant-id': 't1',
                    'x-user-id': 'u1'
                },
                payload: { profile: { business_name: 'Acme New' } }
            });

            expect(res.statusCode).toBe(200);
            expect(res.json().onboarding.profile.business_name).toBe('Acme New');
        });
    });

    describe('Dispatch Run APIs', () => {
        it('POST /dispatch_runs should return 201 on success', async () => {
            const { DispatchRunService } = await import('../src/services/dispatch_run_service');
            const mockRun = { id: 'run-1', tenant_id: 't1', dispatch_date: '2026-03-15', status: 'draft', created_by: 'u1' };
            vi.spyOn(DispatchRunService.prototype, 'createDispatchRun').mockResolvedValue(mockRun as any);

            const res = await app.inject({
                method: 'POST',
                url: '/api/dispatch_runs',
                headers: {
                    'x-tenant-id': 't1',
                    'x-user-id': 'u1',
                    'x-user-role': 'admin'
                },
                payload: { dispatch_date: '2026-03-15' }
            });

            expect(res.statusCode).toBe(201);
            expect(res.json().dispatch_run.id).toBe('run-1');
        });

        it('POST /dispatch_runs should return 401 if tenant context is missing', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/api/dispatch_runs',
                payload: { dispatch_date: '2026-03-15' }
            });

            expect(res.statusCode).toBe(401);
            expect(res.json().error).toContain('Unauthorized');
        });

        it('POST /dispatch_runs should return 400 on validation error', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/api/dispatch_runs',
                headers: {
                    'x-tenant-id': 't1',
                    'x-user-id': 'u1',
                    'x-user-role': 'admin'
                },
                payload: { dispatch_date: 'invalid-date' }
            });

            expect(res.statusCode).toBe(400);
        });

        it('POST /dispatch_runs should return 409 if duplicate dispatch date', async () => {
            const { DispatchRunService } = await import('../src/services/dispatch_run_service');
            vi.spyOn(DispatchRunService.prototype, 'createDispatchRun').mockRejectedValue(new Error('A dispatch run already exists for this date.'));

            const res = await app.inject({
                method: 'POST',
                url: '/api/dispatch_runs',
                headers: {
                    'x-tenant-id': 't1',
                    'x-user-id': 'u1',
                    'x-user-role': 'admin'
                },
                payload: { dispatch_date: '2026-03-15' }
            });

            expect(res.statusCode).toBe(409);
        });
    });
});
