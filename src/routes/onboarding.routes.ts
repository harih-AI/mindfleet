import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { OnboardingService } from '../services/OnboardingService';
import { TenantRepository } from '../repositories/TenantRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { UsageCounterRepository } from '../repositories/UsageCounterRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { ShopRepository } from '../repositories/ShopRepository';
import { SkuRepository } from '../repositories/SkuRepository';
import { requireRole } from '../middleware/authGuard';

export const onboardingRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);

    const onboardingService = new OnboardingService(
        new TenantRepository(),
        eventJournalService,
        new TenantSettingsRepository(),
        new UsageCounterRepository(),
        new StaffRepository(),
        new ShopRepository(),
        new SkuRepository()
    );

    /**
     * GET /onboarding/state
     */
    fastify.get('/onboarding/state', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) {
            return reply.code(401).send({ error: 'Unauthorized', message: 'Tenant context required' });
        }

        try {
            const state = await onboardingService.getOnboardingState(tenantId);
            return { onboarding: state };
        } catch (error: any) {
            return reply.code(error.message.includes('not found') ? 404 : 500).send({ error: error.message });
        }
    });

    /**
     * PATCH /onboarding/state
     */
    fastify.patch('/onboarding/state', { preHandler: [requireRole(['OWNER', 'ADMIN'])] }, async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) {
            return reply.code(401).send({ error: 'Unauthorized' });
        }

        try {
            const payload = request.body as any;
            const updatedState = await onboardingService.patchOnboardingState(tenantId, payload, userId);
            return { onboarding: updatedState };
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    /**
     * POST /onboarding/activate
     */
    fastify.post('/onboarding/activate', { preHandler: [requireRole(['OWNER', 'ADMIN'])] }, async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) {
            return reply.code(401).send({ error: 'Unauthorized' });
        }

        try {
            await onboardingService.activateTenant(tenantId, userId);
            return { message: 'Tenant activated successfully' };
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    // Legacy/Individual handlers (Scoped to tenant_id in URL) - Strictly verify context matches param
    fastify.get('/tenants/:tenant_id/onboarding/status', async (request, reply) => {
        const { tenant_id } = request.params as { tenant_id: string };
        const ctxTenantId = request.tenantContext?.tenant_id;

        if (ctxTenantId && ctxTenantId !== tenant_id) {
            return reply.code(403).send({ error: 'Forbidden', message: 'Tenant mismatch' });
        }

        try {
            const status = await onboardingService.getOnboardingStatus(tenant_id);
            return status;
        } catch (error: any) {
            return reply.code(404).send({ error: error.message });
        }
    });
};
