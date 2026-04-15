import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchApprovalService } from '../services/dispatch_approval_service';

export class DispatchApprovalController {
    constructor(private readonly approvalService: DispatchApprovalService) {}

    async approve(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] as string;
        const role = tenantContext?.role || request.headers['x-user-role'] as string;
        const { id, dispatch_run_id } = request.params as { id?: string; dispatch_run_id?: string };
        const runId = id || dispatch_run_id;

        if (!tenantId || !userId || !runId) {
            return reply.code(401).send({ error: 'Unauthorized: missing context or run id' });
        }

        try {
            const run = await this.approvalService.approveDispatch(tenantId, userId, role, runId);
            
            return reply.code(200).send({
                dispatch_run_id: run.id,
                status: run.status,
                approved_by: run.approved_by_user_id,
                approved_at: run.approved_at
            });
        } catch (error: any) {
            if (error.message.includes('Unauthorized')) {
                return reply.code(403).send({ error: error.message });
            }
            if (error.message.includes('not found')) {
                return reply.code(404).send({ error: error.message });
            }
            return reply.code(400).send({ error: error.message });
        }
    }
}
