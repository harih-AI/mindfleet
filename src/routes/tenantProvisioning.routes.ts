import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { TenantProvisioningService } from '../services/TenantProvisioningService';
import { UserRepository } from '../repositories/UserRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { UsageCounterRepository } from '../repositories/UsageCounterRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';

export const tenantProvisioningRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    
    const provisioningService = new TenantProvisioningService(
        new UserRepository(),
        new TenantRepository(),
        new MembershipRepository(),
        new TenantSettingsRepository(),
        new UsageCounterRepository(),
        eventJournalService
    );

    fastify.post('/tenants/provision', async (request, reply) => {
        const body = request.body as any;

        // Step 1: Validate request input
        if (!body.company_name || !body.admin_email || !body.admin_name) {
            return reply.code(400).send({
                error: 'Bad Request',
                message: 'Missing required fields: company_name, admin_email, admin_name'
            });
        }

        try {
            const result = await provisioningService.provision({
                company_name: body.company_name,
                admin_email: body.admin_email,
                admin_name: body.admin_name,
                password: body.password
            });
            return reply.code(201).send(result);
        } catch (error: any) {
            if (error.message.includes('already exists')) {
                return reply.code(409).send({ error: 'Conflict', message: error.message });
            }
            return reply.code(500).send({ error: 'Internal Server Error', message: error.message });
        }
    });
};
