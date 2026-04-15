import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantLifecycleService } from '../services/TenantLifecycleService';
import { TenantRepository } from '../repositories/TenantRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';

export const tenantLifecycleRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const lifecycleService = new TenantLifecycleService(
        new TenantRepository(),
        eventJournalService
    );

    /**
     * POST /tenant/activate
     */
    fastify.post(
        '/tenant/activate',
        { preHandler: [requireRole(['OWNER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            try {
                await lifecycleService.activate(tenantId, actorUserId);
                return { message: 'Tenant activated successfully' };
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );

    /**
     * POST /tenant/suspend
     */
    fastify.post(
        '/tenant/suspend',
        { preHandler: [requireRole(['OWNER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            try {
                await lifecycleService.suspend(tenantId, actorUserId);
                return { message: 'Tenant suspended successfully' };
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );

    /**
     * POST /tenant/archive
     */
    fastify.post(
        '/tenant/archive',
        { preHandler: [requireRole(['OWNER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            try {
                await lifecycleService.archive(tenantId, actorUserId);
                return { message: 'Tenant archived successfully' };
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );
};
