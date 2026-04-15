import { FastifyInstance } from 'fastify';
import { ShopEligibilityController } from '../controllers/shop_eligibility_controller.js';
import { ShopEligibilityService } from '../services/shop_eligibility_service.js';
import { ShopRepository } from '../repositories/ShopRepository.js';
import { ShopCadenceRepository } from '../repositories/ShopCadenceRepository.js';
import { CreditLimitRepository } from '../repositories/CreditLimitRepository.js';

export async function shopEligibilityRoutes(fastify: FastifyInstance) {
    const shopRepo = new ShopRepository();
    const cadenceRepo = new ShopCadenceRepository();
    const creditRepo = new CreditLimitRepository();

    const eligibilityService = new ShopEligibilityService(shopRepo, cadenceRepo, creditRepo);
    const eligibilityController = new ShopEligibilityController(eligibilityService);

    fastify.post('/dispatch_runs/eligibility', eligibilityController.getEligibleShops.bind(eligibilityController));
    fastify.post('/dispatch-runs/eligibility', eligibilityController.getEligibleShops.bind(eligibilityController));
}
