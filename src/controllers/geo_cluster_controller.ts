import { FastifyRequest, FastifyReply } from 'fastify';
import { GeoClusterService } from '../services/geo_cluster_service';

export class GeoClusterController {
    constructor(private clusterService: GeoClusterService) {}

    async clusterShops(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const { dispatch_run_id, shops } = request.body as { 
            dispatch_run_id: string;
            shops: string[] | { shop_id: string; latitude: number; longitude: number }[];
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!dispatch_run_id || !shops) {
            return reply.code(400).send({ error: 'dispatch_run_id and shops are required' });
        }

        try {
            // Normalize input if objects were passed instead of pure IDs
            let shopIds: string[];
            if (Array.isArray(shops) && shops.length > 0 && typeof shops[0] === 'object') {
                shopIds = (shops as { shop_id: string }[]).map(s => s.shop_id);
            } else {
                shopIds = shops as string[];
            }

            const clusters = await this.clusterService.clusterShops(tenantId, dispatch_run_id, shopIds);
            
            return reply.code(200).send({
                dispatch_run_id,
                clusters: clusters
            });
        } catch (error: any) {
            return reply.code(error.message.includes('No shops') ? 400 : 500).send({ error: error.message });
        }
    }
}
