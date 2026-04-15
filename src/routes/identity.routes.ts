import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { IdentityService } from '../services/IdentityService';
import { AuthService } from '../services/AuthService';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { UserRepository } from '../repositories/UserRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { StaffRepository } from '../repositories/StaffRepository';

export const identityRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const userRepo = new UserRepository();
    const membershipRepo = new MembershipRepository();
    const tenantRepo = new TenantRepository();
    const staffRepo = new StaffRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const identityService = new IdentityService(userRepo, membershipRepo, tenantRepo, staffRepo);
    const authService = new AuthService(userRepo, membershipRepo, staffRepo, eventJournalService);

    /**
     * GET /me
     * Returns the authenticated identity scoped to a tenant.
     * Strictly uses JWT context for security.
     */
    fastify.get('/me', async (request, reply) => {
        const userId = request.tenantContext?.user_id;
        const tenantId = request.tenantContext?.tenant_id;

        if (!userId) {
            return reply.code(200).send({ authenticated: false, message: 'Authentication required' });
        }

        try {
            const identity = await identityService.resolveIdentity(userId, tenantId);
            const { password_hash, ...safeUser } = identity.user as any;
            return { ...identity, user: safeUser };
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    fastify.get('/identity/me', async (request, reply) => {
        const userId = request.tenantContext?.user_id;
        const tenantId = request.tenantContext?.tenant_id;

        if (!userId) {
            return reply.code(200).send({ authenticated: false, message: 'Unauthorized' });
        }

        try {
            const identity = await identityService.resolveIdentity(userId, tenantId);
            return identity;
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });
};
