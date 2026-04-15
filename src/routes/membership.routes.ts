import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { MembershipService } from '../services/MembershipService';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';
import { z } from 'zod';

const postMemberSchema = z.object({
    user_id: z.string().uuid(),
    role: z.string().min(1)
});

export const membershipRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const membershipRepo = new MembershipRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const membershipService = new MembershipService(membershipRepo, eventJournalService);

    /**
     * GET /memberships/me
     * Fetch the current user's tenant memberships.
     */
    fastify.get('/memberships/me', async (request, reply) => {
        const userId = request.tenantContext?.user_id;
        if (!userId) return reply.code(401).send({ error: 'Unauthorized' });
        return await membershipService.getUserTenants(userId);
    });

    /**
     * GET /members
     * Fetch all members of the current tenant.
     */
    fastify.get('/members', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });
        return await membershipService.getTenantMembers(tenantId);
    });

    /**
     * POST /members
     * Add a new member to the current tenant.
     */
    fastify.post(
        '/members',
        { preHandler: [requireRole(['OWNER', 'ADMIN'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            try {
                const body = postMemberSchema.parse(request.body);
                const membership = await membershipService.addMember(tenantId, body.user_id, body.role);
                return reply.code(201).send(membership);
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );

    /**
     * DELETE /members/:membership_id
     * Revoke access for a member of the current tenant.
     */
    fastify.delete(
        '/members/:membership_id',
        { preHandler: [requireRole(['OWNER', 'ADMIN'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const actorUserId = request.tenantContext?.user_id!;
            const { membership_id } = request.params as { membership_id: string };

            try {
                await membershipService.removeMember(tenantId, membership_id, actorUserId);
                return reply.code(204).send();
            } catch (error: any) {
                return reply.code(400).send({ error: error.message });
            }
        }
    );
};
