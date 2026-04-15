import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournalService } from '../services/EventJournalService';
import { EventJournalController } from '../controllers/EventJournalController';
import { EventReplayEngine } from '../services/event_replay_engine';
import { EventReplayController } from '../controllers/event_replay_controller';
import { EventExportService } from '../services/event_export_service';
import { EventExportController } from '../controllers/event_export_controller';
import { requireRole } from '../middleware/authGuard';

export const auditRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const eventJournalRepo = new EventJournalRepository();
    const journalService = new EventJournalService(eventJournalRepo);
    const journalController = new EventJournalController(journalService);

    const replayEngine = new EventReplayEngine(eventJournalRepo);
    const replayController = new EventReplayController(replayEngine);

    const exportService = new EventExportService(eventJournalRepo);
    const exportController = new EventExportController(exportService);

    /**
     * GET /tenant/audit-logs
     * Retrieves all events for the current tenant.
     */
    fastify.get(
        '/tenant/audit-logs',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        async (request, reply) => {
            const tenantId = request.tenantContext?.tenant_id!;
            const { event_type, event_category, entity_type } = request.query as any;

            try {
                const events = await eventJournalRepo.findWithFilters({
                    tenant_id: tenantId,
                    event_type,
                    event_category,
                    entity_type
                });
                return { tenant_id: tenantId, events };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );

    /**
     * GET /tenant/audit-logs/entity/:type/:id
     * Retrieves history for a specific entity.
     */
    fastify.get(
        '/tenant/audit-logs/entity/:type/:id',
        { preHandler: [requireRole(['OWNER', 'ADMIN', 'MANAGER'])] },
        async (request, reply) => {
            const { type, id } = request.params as { type: string; id: string };
            try {
                const events = await journalService.getHistory(type, id);
                return { entity_type: type, entity_id: id, events };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );

    /**
     * GET /tenant/audit-logs/replay/:type/:id
     * Replays events for a specific entity.
     */
    fastify.get(
        '/tenant/audit-logs/replay/:type/:id',
        { preHandler: [requireRole(['OWNER', 'ADMIN'])] },
        async (request, reply) => {
            const { type, id } = request.params as { type: string; id: string };
            try {
                const state = await replayEngine.replay(type, id);
                return { entity_type: type, entity_id: id, state };
            } catch (error: any) {
                return reply.code(500).send({ error: error.message });
            }
        }
    );

    /**
     * Legacy / Export compatibility
     */
    fastify.get('/events/export', { preHandler: [requireRole(['OWNER', 'ADMIN'])] }, exportController.export.bind(exportController));
};
