import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventExportService } from '../../src/services/event_export_service';

describe('EventExportService', () => {
    let service: EventExportService;
    const mockRepo = {
        findWithFilters: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new EventExportService(mockRepo as any);
    });

    it('should fetch events and generate correct audit report', async () => {
        const tenantId = 't-1';
        const mockEvents = [
            { event_category: 'dispatch', entity_type: 'dispatch_run' },
            { event_category: 'dispatch', entity_type: 'dispatch_run' },
            { event_category: 'billing', entity_type: 'invoice' },
            { event_category: 'inventory', entity_type: 'inventory_batch' }
        ];

        mockRepo.findWithFilters.mockResolvedValue(mockEvents);

        const result = await service.exportAuditLogs({ tenant_id: tenantId });

        expect(result.tenant_id).toBe(tenantId);
        expect(result.events).toHaveLength(4);
        expect(result.report.total_events).toBe(4);
        expect(result.report.categories.dispatch).toBe(2);
        expect(result.report.categories.billing).toBe(1);
        expect(result.report.categories.inventory).toBe(1);
        expect(result.report.entity_types.dispatch_run).toBe(2);
        expect(result.report.entity_types.invoice).toBe(1);
    });

    it('should handle zero events gracefully', async () => {
        mockRepo.findWithFilters.mockResolvedValue([]);

        const result = await service.exportAuditLogs({ tenant_id: 't-1' });

        expect(result.report.total_events).toBe(0);
        expect(result.report.categories).toEqual({});
    });

    it('should respect filter parameters and pass them to repository', async () => {
        const filters = {
            tenant_id: 't-1',
            start_date: '2026-01-01',
            end_date: '2026-01-31'
        };

        mockRepo.findWithFilters.mockResolvedValue([]);

        await service.exportAuditLogs(filters);

        expect(mockRepo.findWithFilters).toHaveBeenCalledWith(filters);
    });
});
