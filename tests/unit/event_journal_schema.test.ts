import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventJournalService } from '../../src/services/EventJournalService';
import { EventCategory } from '../../src/types';

describe('EventJournalService', () => {
    let service: EventJournalService;
    const mockRepo = {
        create: vi.fn(),
        findByEntity: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new EventJournalService(mockRepo as any);
    });

    it('should successfully log a valid event', async () => {
        const eventParams = {
            tenant_id: 't-123',
            user_id: 'u-456',
            event_type: 'DispatchApproved',
            event_category: 'dispatch' as EventCategory,
            entity_type: 'dispatch_run',
            entity_id: 'run-789',
            metadata: { confirmed: true }
        };

        mockRepo.create.mockResolvedValue({ id: 'e-1', ...eventParams, created_at: new Date().toISOString() });

        const result = await service.logEvent(eventParams);

        expect(result.id).toBe('e-1');
        expect(mockRepo.create).toHaveBeenCalled();
    });

    it('should throw error if event_type is missing', async () => {
        const eventParams: any = {
            tenant_id: 't-123',
            event_category: 'dispatch',
            entity_type: 'dispatch_run',
            entity_id: 'run-789'
        };

        await expect(service.logEvent(eventParams)).rejects.toThrow('Event type is required');
    });

    it('should throw error if entity_type is missing', async () => {
        const eventParams: any = {
            tenant_id: 't-123',
            event_type: 'InvoiceGenerated',
            event_category: 'billing',
            entity_id: 'inv-123'
        };

        await expect(service.logEvent(eventParams)).rejects.toThrow('Entity type is required');
    });

    it('should throw error if entity_id is missing', async () => {
        const eventParams: any = {
            tenant_id: 't-123',
            event_type: 'PaymentRecorded',
            event_category: 'billing',
            entity_type: 'payment'
        };

        await expect(service.logEvent(eventParams)).rejects.toThrow('Entity ID is required');
    });

    it('should correctly fetch history for an entity', async () => {
        mockRepo.findByEntity.mockResolvedValue([
            { id: 'e-1', event_type: 'DispatchRunCreated' },
            { id: 'e-2', event_type: 'DispatchApproved' }
        ]);

        const history = await service.getHistory('dispatch_run', 'run-789');

        expect(history).toHaveLength(2);
        expect(mockRepo.findByEntity).toHaveBeenCalledWith('dispatch_run', 'run-789');
    });
});
