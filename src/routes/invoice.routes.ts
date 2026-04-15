import { FastifyInstance } from 'fastify';
import { InvoiceController } from '../controllers/invoice_controller';
import { BatchInvoiceController } from '../controllers/batch_invoice_controller';
import { InvoiceGenerationService } from '../services/invoice_generation_service';
import { BatchInvoiceService } from '../services/batch_invoice_service';
import { InvoiceRepository } from '../repositories/InvoiceRepository';
import { InvoiceLineItemRepository } from '../repositories/InvoiceLineItemRepository';
import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { DispatchLineItemRepository } from '../repositories/DispatchLineItemRepository';
import { SkuCatalogRepository } from '../repositories/SkuCatalogRepository';
import { requireRole } from '../middleware/authGuard';

export async function invoiceRoutes(fastify: FastifyInstance) {
    const invoiceRepo = new InvoiceRepository();
    const lineItemRepo = new InvoiceLineItemRepository();
    const runRepo = new DispatchRunRepository();
    const dispatchItemRepo = new DispatchLineItemRepository();
    const skuRepo = new SkuCatalogRepository();

    const generationService = new InvoiceGenerationService(
        invoiceRepo,
        runRepo,
        dispatchItemRepo,
        skuRepo,
        lineItemRepo
    );

    const batchService = new BatchInvoiceService(
        invoiceRepo,
        runRepo,
        dispatchItemRepo,
        skuRepo
    );

    const generationController = new InvoiceController(generationService);
    const batchController = new BatchInvoiceController(batchService);

    // Apply Admin/Manager role guard to all invoice routes
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));

    fastify.post('/dispatch_runs/:dispatch_run_id/generate-invoices', generationController.generate.bind(generationController));
    fastify.get('/dispatch_runs/:dispatch_run_id/invoices', generationController.listByRun.bind(generationController));
    fastify.get('/invoices', generationController.listAll.bind(generationController));
    fastify.get('/invoices/:id', generationController.getById.bind(generationController));
    fastify.get('/invoices/:id/lines', generationController.getLines.bind(generationController));
    fastify.patch('/invoices/:id/cancel', generationController.cancel.bind(generationController));
    fastify.post('/dispatch_runs/:dispatch_run_id/invoices/batch', batchController.generateBatch.bind(batchController));
}
