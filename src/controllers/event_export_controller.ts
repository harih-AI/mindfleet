import { FastifyRequest, FastifyReply } from 'fastify';
import { EventExportService } from '../services/event_export_service';

export class EventExportController {
    constructor(private service: EventExportService) {}

    /**
     * GET /events/export
     */
    async export(request: FastifyRequest, reply: FastifyReply) {
        const query = request.query as {
            tenant_id?: string;
            event_type?: string;
            event_category?: string;
            entity_type?: string;
            start_date?: string;
            end_date?: string;
            format?: 'json' | 'csv';
        };

        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || query.tenant_id;

        if (!tenantId) {
            return reply.code(400).send({ error: 'Tenant context or tenant_id filter is required' });
        }

        // Security: If tenant context exists, force it. 
        // If not (e.g. system admin), use query tenant_id.
        const effectiveTenantId = tenantContext?.tenant_id || query.tenant_id;

        try {
            const result = await this.service.exportAuditLogs({
                tenant_id: effectiveTenantId as string,
                event_type: query.event_type,
                event_category: query.event_category,
                entity_type: query.entity_type,
                start_date: query.start_date,
                end_date: query.end_date
            });

            if (query.format === 'csv') {
                const csv = this.convertToCSV(result.events);
                return reply
                    .header('Content-Type', 'text/csv')
                    .header('Content-Disposition', `attachment; filename="audit_export_${effectiveTenantId}.csv"`)
                    .send(csv);
            }

            return reply.code(200).send(result);
        } catch (error: any) {
            return reply.code(500).send({ 
                error: error.message,
                code: 'EXPORT_FAILED'
            });
        }
    }

    private convertToCSV(events: any[]): string {
        if (events.length === 0) return '';
        
        const headers = Object.keys(events[0]);
        const rows = events.map(event => {
            return headers.map(header => {
                const val = event[header];
                if (typeof val === 'object') return JSON.stringify(val).replace(/"/g, '""');
                return `"${val}"`;
            }).join(',');
        });

        return [headers.join(','), ...rows].join('\n');
    }
}
