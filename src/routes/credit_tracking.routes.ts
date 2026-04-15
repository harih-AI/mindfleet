import { FastifyInstance } from 'fastify';
import { CreditTrackingController } from '../controllers/credit_tracking_controller';
import { OutstandingBalanceService } from '../services/outstanding_balance_service';
import { InvoiceRepository } from '../repositories/InvoiceRepository';

export async function creditTrackingRoutes(fastify: FastifyInstance) {
    const invoiceRepo = new InvoiceRepository();
    const service = new OutstandingBalanceService(invoiceRepo);
    const controller = new CreditTrackingController(service);

    fastify.get('/shops/:shop_id/credit-status', controller.getCreditStatus.bind(controller));
}
