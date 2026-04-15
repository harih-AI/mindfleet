import { FastifyRequest, FastifyReply } from 'fastify';
import { ShopEligibilityService } from '../services/shop_eligibility_service';

export class ShopEligibilityController {
    constructor(private eligibilityService: ShopEligibilityService) {}

    async getEligibleShops(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const { dispatch_date, dispatch_run_id } = request.body as { 
            dispatch_date: string;
            dispatch_run_id?: string;
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!dispatch_date) {
            return reply.code(400).send({ error: 'dispatch_date is required' });
        }

        try {
            const shops = await this.eligibilityService.getEligibleShops(tenantId, dispatch_date);
            
            return reply.code(200).send({
                dispatch_run_id,
                eligible_shops: shops.map(s => ({
                    shop_id: s.id,
                    shop_name: s.name
                }))
            });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
