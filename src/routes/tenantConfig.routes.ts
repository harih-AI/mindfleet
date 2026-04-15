import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantConfigService } from '../services/TenantConfigService';
import { TenantConfigRepository } from '../repositories/TenantConfigRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';

export const tenantConfigRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const configService = new TenantConfigService(
        new TenantConfigRepository(),
        eventJournalService
    );

    /**
     * POST /tenant/config
     * Sets a configuration value for the current tenant.
     */
    fastify.post(
        '/tenant/config',
        { preHandler: [requireRole(['OWNER', 'ADMIN'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            const { config_key, config_value } = request.body as any;

            try {
                const result = await configService.set(tenantId, actorUserId, config_key, config_value);
                return reply.code(200).send(result);
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );

    /**
     * GET /tenant/config
     * Retrieves all settings for the current tenant.
     */
    fastify.get(
        '/tenant/config',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            try {
                const result = await configService.getAll(tenantId);
                return reply.code(200).send(result);
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );

    /**
     * GET /tenant/config/flags
     * Shorthand for boolean feature flags.
     */
    fastify.get(
        '/tenant/config/flags',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            try {
                const flags = await configService.getFeatureFlags(tenantId);
                return reply.code(200).send({ feature_flags: flags });
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );
};
