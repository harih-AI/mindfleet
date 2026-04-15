import { FastifyInstance } from 'fastify';
import { DispatchDemandController } from '../controllers/dispatch_demand_controller.js';
import { DemandCalculationService } from '../services/demand_calculation_service.js';
import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository.js';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository.js';
import { ShopCadenceRepository } from '../repositories/ShopCadenceRepository.js';

export async function dispatchDemandRoutes(fastify: FastifyInstance) {
    const skuRepo = new SkuCatalogRepository();
    const lineItemRepo = new DispatchLineItemRepository();
    const cadenceRepo = new ShopCadenceRepository();

    const demandService = new DemandCalculationService(skuRepo, lineItemRepo, cadenceRepo);
    const demandController = new DispatchDemandController(demandService);

    fastify.post('/dispatch_runs/calculate_demand', demandController.calculateDemand.bind(demandController));
    fastify.post('/dispatch-runs/calculate-demand', demandController.calculateDemand.bind(demandController));
}
