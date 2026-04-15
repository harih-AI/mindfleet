import { FastifyRequest, FastifyReply } from 'fastify';
import { OperationalSignalService } from '../services/OperationalSignalService.js';

export class OperationalSignalController {
    constructor(private signalService: OperationalSignalService) {}

    /**
     * GET /operational/signals
     */
    async list(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { search, severity } = request.query as { search?: string; severity?: string };

        try {
            const signals = await this.signalService.listSignals(tenantId, search, severity);
            return reply.code(200).send(signals);
        } catch (error: any) {
            request.log.error(error);
            return reply.code(500).send({ error: 'Internal Server Error' });
        }
    }

    /**
     * POST /operational/signals/acknowledge
     */
    async acknowledge(request: FastifyRequest, reply: FastifyReply) {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;

        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });

        const { signal_id } = request.body as { signal_id: string };

        if (!signal_id) {
            return reply.code(400).send({ error: 'signal_id is required' });
        }

        try {
            const success = await this.signalService.acknowledgeSignal(tenantId, userId, signal_id);
            return reply.code(200).send({ success });
        } catch (error: any) {
            request.log.error(error);
            return reply.code(500).send({ error: 'Internal Server Error' });
        }
    }
}
