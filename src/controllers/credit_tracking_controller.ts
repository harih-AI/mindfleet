import { FastifyRequest, FastifyReply } from 'fastify';
import { OutstandingBalanceService } from '../services/outstanding_balance_service';

export class CreditTrackingController {
    constructor(private service: OutstandingBalanceService) {}

    /**
     * GET /shops/:shop_id/credit-status
     */
    async getCreditStatus(request: FastifyRequest, reply: FastifyReply) {
        const { shop_id } = request.params as { shop_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        if (!tenantId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const status = await this.service.getShopCreditStatus(tenantId, shop_id);
            return reply.code(200).send(status);
        } catch (error: any) {
            if (error.message.includes('not found')) {
                return reply.code(404).send({ error: error.message });
            }
            return reply.code(500).send({ 
                error: error.message,
                code: 'INTERNAL_SERVER_ERROR'
            });
        }
    }
}
