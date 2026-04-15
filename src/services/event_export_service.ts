import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventJournal } from '../types';

export interface AuditReport {
    total_events: number;
    categories: Record<string, number>;
    entity_types: Record<string, number>;
}

export interface ExportResult {
    tenant_id: string;
    events: EventJournal[];
    report: AuditReport;
}

export class EventExportService {
    constructor(private repository: EventJournalRepository) {}

    async exportAuditLogs(filters: {
        tenant_id: string;
        event_type?: string;
        event_category?: string;
        entity_type?: string;
        start_date?: string;
        end_date?: string;
    }): Promise<ExportResult> {
        // 1. Fetch Events
        const events = await this.repository.findWithFilters(filters);

        // 2. Generate Aggregated Report
        const report: AuditReport = {
            total_events: events.length,
            categories: {},
            entity_types: {}
        };

        for (const event of events) {
            // Aggregate by category
            const category = event.event_category || 'unknown';
            report.categories[category] = (report.categories[category] || 0) + 1;

            // Aggregate by entity type
            const entityType = event.entity_type || 'unknown';
            report.entity_types[entityType] = (report.entity_types[entityType] || 0) + 1;
        }

        return {
            tenant_id: filters.tenant_id,
            events,
            report
        };
    }
}
