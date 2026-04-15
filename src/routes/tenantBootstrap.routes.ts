import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantBootstrapService } from '../services/TenantBootstrapService';
import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { ShopRepository } from '../repositories/ShopRepository';
import { SkuRepository } from '../repositories/SkuRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { TenantRepository } from '../repositories/TenantRepository';
import { requireRole } from '../middleware/authGuard';

export const tenantBootstrapRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const bootstrapService = new TenantBootstrapService(
        new TenantSettingsRepository(),
        new ShopRepository(),
        new SkuRepository(),
        new StaffRepository(),
        eventJournalService,
        new TenantRepository()
    );

    /**
     * POST /tenant/bootstrap
     * Initializes a tenant's registry, catalog, and baseline staff.
     */
    fastify.post(
        '/tenant/bootstrap',
        { preHandler: [requireRole(['OWNER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const adminUserId = request.tenantContext?.user_id!;

            try {
                const result = await bootstrapService.bootstrap(tenantId, adminUserId);
                return reply.code(200).send(result);
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );
};
