import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { FeatureFlagService } from '../services/FeatureFlagService';
import { FeatureFlagRepository } from '../repositories/FeatureFlagRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';

export const featureFlagRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const flagRepo = new FeatureFlagRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const flagService = new FeatureFlagService(flagRepo, eventJournalService);

    /**
     * GET /tenant/feature-flags
     * Retrieves all flags for the current tenant.
     */
    fastify.get(
        '/tenant/feature-flags',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER', 'STAFF'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            try {
                const flags = await flagService.getFlags(tenantId);
                return { tenant_id: tenantId, flags };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );

    /**
     * POST /tenant/feature-flags
     * Updates a flag value for the current tenant.
     */
    fastify.post(
        '/tenant/feature-flags',
        { preHandler: [requireRole(['OWNER', 'ADMIN'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            const { flag_key, flag_value } = request.body as any;

            if (!flag_key || flag_value === undefined) {
                return reply.code(400).send({ error: 'Missing flag_key or flag_value' });
            }

            try {
                await flagService.setFlag(tenantId, actorUserId, flag_key, flag_value);
                return { success: true, flag_key, flag_value };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );
};
