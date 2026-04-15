import { FastifyRequest, FastifyReply } from 'fastify';
import { DemandCalculationService } from '../services/demand_calculation_service';

export class DispatchDemandController {
    constructor(private demandService: DemandCalculationService) {}

    async calculateDemand(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const { dispatch_run_id, shops } = request.body as { 
            dispatch_run_id: string;
            shops: string[];
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!dispatch_run_id || !shops || !Array.isArray(shops) || shops.length === 0) {
            return reply.code(400).send({ error: 'dispatch_run_id and non-empty shops array are required' });
        }

        try {
            await this.demandService.calculateAndPersistDemand(tenantId, dispatch_run_id, shops);
            
            return reply.code(200).send({
                dispatch_run_id,
                message: 'Demand calculation completed and persisted successfully'
            });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
