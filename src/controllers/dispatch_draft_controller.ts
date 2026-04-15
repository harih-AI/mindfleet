import { FastifyRequest, FastifyReply } from 'fastify';
import { DispatchDraftService } from '../services/dispatch_draft_service';
import { z } from 'zod';

const saveDraftSchema = z.object({
    dispatch_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
    objective_config: z.any().optional(),
    assignments: z.array(z.object({
        staff_id: z.string().uuid(),
        distance_est_km: z.number().optional(),
        sla_risk_score: z.number().optional(),
        stops: z.array(z.object({
            shop_id: z.string().uuid(),
            stop_order: z.number().int().min(0)
        }))
    }))
});

export class DispatchDraftController {
    constructor(private readonly dispatchDraftService: DispatchDraftService) {}

    async saveDraft(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        const userId = tenantContext?.user_id || request.headers['x-user-id'] as string;

        if (!tenantId || !userId) {
            return reply.code(401).send({ error: 'Unauthorized: missing tenant context' });
        }

        try {
            const body = saveDraftSchema.parse(request.body);
            const run = await this.dispatchDraftService.saveDraft(tenantId, userId, {
                dispatchDate: body.dispatch_date,
                objective_config: body.objective_config,
                assignments: body.assignments
            });

            return reply.code(200).send({ 
                message: 'Dispatch draft saved successfully',
                dispatch_run_id: run.id,
                dispatch_version: run.dispatch_version
            });
        } catch (error: any) {
            if (error instanceof z.ZodError) {
                return reply.code(400).send({ error: 'Validation Error', details: error.issues });
            }
            return reply.code(400).send({ error: error.message });
        }
    }
}
