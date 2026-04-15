import { FastifyRequest, FastifyReply } from 'fastify';
import { StockSufficiencyService } from '../services/stock_sufficiency_service';

export class StockValidatorController {
    constructor(private service: StockSufficiencyService) {}

    async validate(request: FastifyRequest, reply: FastifyReply) {
        const { dispatch_run_id } = request.params as { dispatch_run_id: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        try {
            const result = await this.service.validateRunStock(tenantId, dispatch_run_id);
            
            if (result.validation_status === 'insufficient_stock') {
                return reply.code(400).send(result);
            }

            return reply.code(200).send(result);
        } catch (error: any) {
            return reply.code(500).send({ 
                error: error.message,
                code: 'STOCK_VALIDATION_ERROR'
            });
        }
    }
}
