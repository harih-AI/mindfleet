import { FastifyRequest, FastifyReply } from 'fastify';
import { PaymentService } from '../services/payment_service';

export class PaymentController {
    constructor(private service: PaymentService) {}

    /**
     * POST /payments
     */
    async record(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = request.tenantContext;
        if (!tenantContext) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        const { tenant_id: tenantId, user_id: userId } = tenantContext;
        const body = request.body as {
            invoice_id: string;
            payment_amount: number;
            payment_method: string;
            payment_reference?: string;
        };

        if (!body.invoice_id || !body.payment_amount || !body.payment_method) {
            return reply.code(400).send({ error: 'Missing required payment fields' });
        }

        try {
            const result = await this.service.recordPayment(tenantId, userId, body);
            return reply.code(201).send(result);
        } catch (error: any) {
            if (error.message.includes('not found')) {
                return reply.code(404).send({ error: error.message });
            }
            if (error.message.includes('Overpayment')) {
                return reply.code(400).send({ 
                    error: error.message,
                    code: 'OVERPAYMENT_REJECTED'
                });
            }
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /payments
     */
    async listAll(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const payments = await this.service.listAll(tenantId);
            return reply.code(200).send({ data: payments });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /payments/:id
     */
    async getById(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        const { id } = request.params as { id: string };

        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const payment = await this.service.getPayment(tenantId, id);
            if (!payment) return reply.code(404).send({ error: 'Payment not found' });
            return payment;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /shops/:shop_id/payments
     */
    async listByShop(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        const { shop_id } = request.params as { shop_id: string };

        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const payments = await this.service.listByShop(tenantId, shop_id);
            return { data: payments };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
