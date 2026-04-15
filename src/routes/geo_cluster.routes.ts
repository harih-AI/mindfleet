import { FastifyInstance } from 'fastify';
import { GeoClusterController } from '../controllers/geo_cluster_controller.js';
import { GeoClusterService } from '../services/geo_cluster_service.js';
import { ShopRepository } from '../repositories/ShopRepository.js';

export async function geoClusterRoutes(fastify: FastifyInstance) {
    const shopRepo = new ShopRepository();
    const clusterService = new GeoClusterService(shopRepo);
    const clusterController = new GeoClusterController(clusterService);

    fastify.post('/dispatch_runs/cluster_shops', clusterController.clusterShops.bind(clusterController));
    fastify.post('/dispatch-runs/cluster-shops', clusterController.clusterShops.bind(clusterController));
}
