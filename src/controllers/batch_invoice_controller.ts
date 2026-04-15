import { FastifyRequest, FastifyReply } from 'fastify';
import { BatchInvoiceService } from '../services/batch_invoice_service';

export class BatchInvoiceController {
    constructor(private service: BatchInvoiceService) {}

    /**
     * POST /dispatch_runs/:dispatch_run_id/invoices/batch
     */
    async generateBatch(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        if (!tenantId) {
            return reply.code(401).send({ error: 'Tenant context missing' });
        }

        try {
            const count = await this.service.generateBatchInvoices(tenantId, dispatch_run_id);
            return reply.code(201).send({
                dispatch_run_id,
                invoices_generated: count
            });
        } catch (error: any) {
            if (error.message.includes('not completed')) {
                return reply.code(400).send({ 
                    error: error.message,
                    code: 'INVOICE_GENERATION_FORBIDDEN' 
                });
            }

            if (error.message.includes('mismatch')) {
                return reply.code(422).send({
                    error: error.message,
                    code: 'INVOICE_TOTAL_MISMATCH'
                });
            }

            return reply.code(500).send({ 
                error: error.message,
                code: 'INTERNAL_SERVER_ERROR'
            });
        }
    }
}
