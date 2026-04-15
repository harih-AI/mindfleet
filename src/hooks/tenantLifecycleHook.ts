import { FastifyRequest, FastifyReply } from 'fastify';
import { TenantRepository } from '../repositories/TenantRepository';

export function createTenantLifecycleHook(tenantRepo: TenantRepository) {
    return async function tenantLifecycleHook(request: FastifyRequest, reply: FastifyReply) {
        // 1. Identify tenant_id — try header first, then URL params
        const tenantId = (request.headers['x-tenant-id'] as string) || (request.params as any)?.tenant_id;

        if (!tenantId) {
            // No tenant context — skip (e.g., /health, /login)
            return;
        }

        // EXEMPTION: Lifecycle management routes themselves must be accessible
        // so that status can actually be changed (e.g., activating a suspended tenant).
        const isLifecycleRoute = request.url.endsWith('/activate') || 
                                request.url.endsWith('/suspend') || 
                                request.url.endsWith('/archive');
        
        if (isLifecycleRoute) return;

        // 2. Fetch tenant status
        const tenant = await tenantRepo.findById(tenantId);
        if (!tenant) {
            return reply.code(404).send({ error: 'Tenant not found' });
        }

        // 3. ARCHIVED — full block
        if (tenant.status === 'ARCHIVED') {
            return reply.code(403).send({
                error: 'Tenant Archived',
                message: 'All access to this tenant is blocked.'
            });
        }

        // 4. SUSPENDED — read-only
        if (tenant.status === 'SUSPENDED') {
            const isReadOperation = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);
            if (!isReadOperation) {
                return reply.code(403).send({
                    error: 'Tenant Suspended',
                    message: 'Write operations are blocked while tenant is in suspended state.'
                });
            }
        }
    };
}

// Default export for app.ts wiring
export const tenantLifecycleHook = createTenantLifecycleHook(new TenantRepository());
