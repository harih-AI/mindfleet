import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { AuthService } from '../services/AuthService';
import { UserRepository } from '../repositories/UserRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
});

export const authRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const authService = new AuthService(
        new UserRepository(),
        new MembershipRepository(),
        new StaffRepository(),
        eventJournalService
    );

    /**
     * POST /login
     * Authenticate user and resolve tenant memberships.
     * Returns JWT token + memberships.
     */
    fastify.post('/login', async (request, reply) => {
        try {
            const body = loginSchema.parse(request.body);
            const result = await authService.login(body.email, body.password);
            return reply.code(200).send(result);
        } catch (error: any) {
            if (error.name === 'ZodError') {
                return reply.code(400).send({ error: 'Validation failed', details: error.errors });
            }
            return reply.code(401).send({ error: error.message });
        }
    });
};
