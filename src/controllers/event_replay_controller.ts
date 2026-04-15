import { FastifyRequest, FastifyReply } from 'fastify';
import { EventReplayEngine } from '../services/event_replay_engine';

export class EventReplayController {
    constructor(private service: EventReplayEngine) {}

    /**
     * GET /events/replay/:entity_type/:entity_id
     */
    async replay(request: FastifyRequest, reply: FastifyReply) {
        const { entity_type, entity_id } = request.params as { entity_type: string; entity_id: string };
        const normalizedType = entity_type.toLowerCase();
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        if (!tenantId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            // Reconstruct State
            const state = await this.service.replay(normalizedType, entity_id);

            // Reconstructed state returned
            return reply.code(200).send({
                entity_type,
                entity_id,
                state: state
            });
        } catch (error: any) {
            if (error.message.includes('No event stream found')) {
                return reply.code(404).send({ error: error.message });
            }
            return reply.code(500).send({ 
                error: error.message,
                code: 'INTERNAL_SERVER_ERROR'
            });
        }
    }
}
