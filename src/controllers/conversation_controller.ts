import { FastifyRequest, FastifyReply } from 'fastify';
import { ConversationHistoryService } from '../services/conversation_history_service';

export class ConversationController {
    constructor(private conversationService: ConversationHistoryService) {}

    async addMessage(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
        const userId = tenantContext?.user_id;
        const body = request.body as any;

        if (!tenantId || !userId) {
            return reply.code(400).send({ error: 'Missing tenant or user identification' });
        }

        if (!body.conversation_id || !body.role || !body.content) {
            return reply.code(400).send({ error: 'Missing conversation_id, role, or content' });
        }

        try {
            const message = await this.conversationService.addMessage({
                tenant_id: tenantId as string,
                user_id: userId as string,
                conversation_id: body.conversation_id,
                role: body.role,
                content: body.content,
                metadata: body.metadata
            });

            return reply.code(201).send({
                success: true,
                data: message
            });
        } catch (error: any) {
            return reply.code(error.message.includes('Invalid') ? 400 : 500).send({ 
                error: 'Failed to store message', 
                message: error.message 
            });
        }
    }

    async getHistory(request: FastifyRequest, reply: FastifyReply) {
        const { conversation_id } = request.params as { conversation_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        if (!tenantId) {
            return reply.code(400).send({ error: 'Missing tenant identification' });
        }

        try {
            const history = await this.conversationService.getConversation(conversation_id, tenantId as string);
            
            return reply.code(200).send({
                success: true,
                conversation_id,
                messages: history.map(m => ({
                    role: m.message_role,
                    content: m.message_content,
                    timestamp: m.created_at
                }))
            });
        } catch (error: any) {
            return reply.code(500).send({ 
                error: 'Failed to retrieve history', 
                message: error.message 
            });
        }
    }
}
