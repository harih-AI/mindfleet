import { FastifyRequest, FastifyReply } from 'fastify';
import { ConversationRetrievalService } from '../services/conversation_retrieval_service';

export class ConversationRetrievalController {
    constructor(private retrievalService: ConversationRetrievalService) {}

    async getHistory(request: FastifyRequest, reply: FastifyReply) {
        const { conversation_id } = request.params as { conversation_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        if (!tenantId) {
            return reply.code(400).send({ error: 'invalid_tenant_context', message: 'Missing tenant identification' });
        }

        try {
            const messages = await this.retrievalService.getAIThread(conversation_id, tenantId as string);
            
            return reply.code(200).send({
                conversation_id,
                messages
            });
        } catch (error: any) {
            if (error.message === 'conversation_not_found') {
                return reply.code(404).send({ error: 'conversation_not_found', message: 'No messages found for this ID' });
            }
            if (error.message === 'missing_conversation_id') {
                return reply.code(400).send({ error: 'missing_conversation_id' });
            }
            return reply.code(500).send({ error: 'internal_error', message: error.message });
        }
    }
}
