import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantUsageService } from '../services/TenantUsageService';
import { TenantUsageRepository } from '../repositories/TenantUsageRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';

export const tenantUsageRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const usageService = new TenantUsageService(
        new TenantUsageRepository(),
        eventJournalService
    );

    /**
     * GET /tenant/usage
     * Retrieves usage telemetry for the current tenant.
     */
    fastify.get(
        '/tenant/usage',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id;
            if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

            try {
                const metrics = await usageService.getUsageSummary(tenantId);
                return { tenant_id: tenantId, metrics };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );
};
