import { FastifyRequest, FastifyReply } from 'fastify';
import { StaffAssignmentService } from '../services/staff_assignment_service';

export class StaffAssignmentController {
    constructor(private assignmentService: StaffAssignmentService) {}

    async assignStaff(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] as string;
        
        const { dispatch_run_id, clusters } = request.body as { 
            dispatch_run_id: string;
            clusters: { cluster_id: string; shops: any[] }[];
        };

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context missing' });
        }

        if (!dispatch_run_id || !clusters || !Array.isArray(clusters)) {
            return reply.code(400).send({ error: 'dispatch_run_id and non-empty clusters array are required' });
        }

        try {
            const assignments = await this.assignmentService.assignClusters(tenantId, dispatch_run_id, clusters);
            
            return reply.code(200).send({
                dispatch_run_id,
                assignments
            });
        } catch (error: any) {
            const statusCode = error.message.includes('No active delivery staff') || error.message.includes('exceeds capacity') 
                ? 400 
                : 500;
            return reply.code(statusCode).send({ error: error.message });
        }
    }
}
