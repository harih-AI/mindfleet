import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantService } from '../services/TenantService';
import { TenantRepository } from '../repositories/TenantRepository';
import { requireRole } from '../middleware/authGuard';

export const tenantRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const tenantRepo = new TenantRepository();
    const tenantService = new TenantService(tenantRepo);

    /**
     * GET /tenant/profile
     * Fetch current tenant details and settings from context.
     */
    fastify.get(
        '/tenant/profile',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            try {
                const tenant = await tenantService.getTenant(tenantId);
                const settings = await tenantService.getTenantSettings(tenantId);
                return { tenant, settings };
            } catch (error: any) {
                return reply.code(404).send({ error: error.message });
            }
        }
    );

    /**
     * GET /tenants/:tenant_id
     * Secured legacy route.
     */
    fastify.get(
        '/tenants/:tenant_id',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        async (request, reply) => {
            const { tenant_id } = request.params as { tenant_id: string };
            const ctxTenantId = request.tenantContext?.tenant_id!;

            if (ctxTenantId !== tenant_id) {
                return reply.code(403).send({ error: 'Tenant context mismatch' });
            }

            try {
                const tenant = await tenantService.getTenant(tenant_id);
                return tenant;
            } catch (error: any) {
                return reply.code(404).send({ error: error.message });
            }
        }
    );
};
