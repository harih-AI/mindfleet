import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { SignupService } from '../services/SignupService';
import { UserRepository } from '../repositories/UserRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';

const signupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    full_name: z.string().min(1, 'Full name is required'),
    company_name: z.string().min(1, 'Company name is required'),
    company_slug: z.string()
        .min(2)
        .max(50)
        .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens only'),
    plan_id: z.string().uuid('plan_id must be a valid UUID').optional()
});

export const signupRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);

    const signupService = new SignupService(
        new UserRepository(),
        new TenantRepository(),
        new MembershipRepository(),
        eventJournalService
    );

    /**
     * POST /signup
     * Self-signup: creates tenant + owner user + membership atomically.
     * Emits TenantRegistered to event_journal.
     * Entry gate for the onboarding state machine.
     */
    fastify.post('/signup', async (request, reply) => {
        try {
            const body = signupSchema.parse(request.body);
            const result = await signupService.signup(body);
            return reply.code(201).send(result);
        } catch (error: any) {
            // Standardize error responses to { error: string, message: string }

            if (error.name === 'ZodError') {
                return reply.code(400).send({
                    error: 'Validation failed',
                    message: 'Please check the required fields and constraints.',
                    details: error.errors
                });
            }

            // Handle Conflict (Existing slug or email)
            if (error.message?.toLowerCase().includes('already')) {
                return reply.code(409).send({
                    error: 'Conflict',
                    message: error.message
                });
            }

            // General catch-all for backend failures
            return reply.code(500).send({
                error: 'Internal Server Error',
                message: error.message
            });
        }
    });
};
