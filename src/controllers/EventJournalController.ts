import { FastifyRequest, FastifyReply } from 'fastify';
import { EventJournalService } from '../services/EventJournalService';
import { EventCategory } from '../types';

export class EventJournalController {
    constructor(private service: EventJournalService) {}

    /**
     * POST /events
     */
    async log(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] as string;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        const body = request.body as {
            event_type: string;
            event_category: EventCategory;
            entity_type: string;
            entity_id: string;
            metadata?: Record<string, any>;
        };

        try {
            const result = await this.service.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                ...body
            });
            return reply.code(201).send(result);
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    }

    /**
     * GET /events/:entity_type/:entity_id
     */
    async getHistory(request: FastifyRequest, reply: FastifyReply) {
        const { entity_type, entity_id } = request.params as { entity_type: string; entity_id: string };
        const normalizedType = entity_type.toLowerCase();
        
        try {
            const history = await this.service.getHistory(normalizedType, entity_id);
            return reply.code(200).send(history);
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
