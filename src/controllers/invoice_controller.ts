import { FastifyRequest, FastifyReply } from 'fastify';
import { InvoiceGenerationService } from '../services/invoice_generation_service';

export class InvoiceController {
    constructor(private service: InvoiceGenerationService) {}

    /**
     * POST /dispatch_runs/:dispatch_run_id/generate-invoices
     */
    async generate(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            const count = await this.service.generateInvoicesForRun(tenantId, dispatch_run_id);
            return reply.code(201).send({
                dispatch_run_id,
                invoices_generated: count
            });
        } catch (error: any) {
            if (error.message.includes('not completed') || error.message.includes('not eligible')) {
                return reply.code(400).send({ 
                    error: error.message,
                    code: 'INVOICE_GENERATION_FORBIDDEN' 
                });
            }

            return reply.code(500).send({ 
                error: error.message,
                code: 'INTERNAL_SERVER_ERROR'
            });
        }
    }

    /**
     * GET /dispatch_runs/:dispatch_run_id/invoices
     */
    async listByRun(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) {
            return reply.code(401).send({ error: 'Tenant context missing' });
        }

        try {
            const invoices = await this.service.getInvoicesForRun(tenantId, dispatch_run_id);
            return reply.code(200).send(invoices);
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /invoices
     */
    async listAll(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) {
            return reply.code(401).send({ error: 'Tenant context missing' });
        }

        try {
            const invoices = await this.service.getAllInvoices(tenantId);
            return reply.code(200).send({ data: invoices });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /invoices/:id
     */
    async getById(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const invoice = await this.service.getInvoice(tenantId, id);
            if (!invoice) return reply.code(404).send({ error: 'Invoice not found' });
            return invoice;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * GET /invoices/:id/lines
     */
    async getLines(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const lines = await this.service.getInvoiceLines(tenantId, id);
            return { data: lines };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }

    /**
     * PATCH /invoices/:id/cancel
     */
    async cancel(request: FastifyRequest, reply: FastifyReply) {
        const { id } = request.params as { id: string };
        const tenantId = request.tenantContext?.tenant_id;

        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const cancelled = await this.service.cancelInvoice(tenantId, id);
            return cancelled;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
