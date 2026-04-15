import { FastifyInstance } from 'fastify';
import { StockValidatorController } from '../controllers/stock_validator_controller';
import { StockSufficiencyService } from '../services/stock_sufficiency_service';
import { InventoryBatchRepository } from '../repositories/InventoryBatchRepository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';

export async function stockValidatorRoutes(fastify: FastifyInstance) {
    const batchRepo = new InventoryBatchRepository();
    const lineItemRepo = new DispatchLineItemRepository();
    const service = new StockSufficiencyService(batchRepo, lineItemRepo);
    const controller = new StockValidatorController(service);

    fastify.get('/dispatch_runs/:dispatch_run_id/validate-stock', controller.validate.bind(controller));
}
