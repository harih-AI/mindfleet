import { FastifyInstance } from 'fastify';
import { PaymentController } from '../controllers/payment_controller';
import { PaymentService } from '../services/payment_service';
import { PaymentRepository } from '../repositories/PaymentRepository';
import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { requireRole } from '../middleware/authGuard';

export async function paymentRoutes(fastify: FastifyInstance) {
    const paymentRepo = new PaymentRepository();
    const invoiceRepo = new InvoiceRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournal = new EventJournalService(eventJournalRepo);
    
    const service = new PaymentService(paymentRepo, invoiceRepo, eventJournal);
    const controller = new PaymentController(service);

    // Apply Admin/Manager role guard to all payment routes
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));

    fastify.post('/payments', controller.record.bind(controller));
    fastify.get('/payments', controller.listAll.bind(controller));
    fastify.get('/payments/:id', controller.getById.bind(controller));
    fastify.get('/shops/:shop_id/payments', controller.listByShop.bind(controller));
}
