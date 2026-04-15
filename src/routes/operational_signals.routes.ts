import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { OperationalSignalController } from '../controllers/OperationalSignalController.js';
import { OperationalSignalService } from '../services/OperationalSignalService.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';

export const operationalSignalsRoutes: FastifyPluginAsync = async (fastify) => {
    const eventJournalRepo = new EventJournalRepository();
    const service = new OperationalSignalService(eventJournalRepo);
    const controller = new OperationalSignalController(service);

    /**
     * @route GET /operational/signals
     * @desc Fetch all active operational signals for the tenant
     */
    fastify.get('/operational/signals', controller.list.bind(controller));

    /**
     * @route POST /operational/signals/acknowledge
     * @desc Acknowledge a surfaced signal
     */
    fastify.post('/operational/signals/acknowledge', controller.acknowledge.bind(controller));
}
