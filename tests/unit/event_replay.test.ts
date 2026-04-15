import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventReplayEngine } from '../../src/services/event_replay_engine';
import { EventType, EntityType } from '../../src/constants/events';

describe('EventReplayEngine', () => {
    let service: EventReplayEngine;
    const mockRepo = {
        findByEntityChronological: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new EventReplayEngine(mockRepo as any);
    });

    it('should reconstruct dispatch run state from multiple events', async () => {
        const runId = 'run-123';
        const date1 = new Date('2026-03-13T10:00:00Z').toISOString();
        const date2 = new Date('2026-03-13T11:00:00Z').toISOString();
        const date3 = new Date('2026-03-13T12:00:00Z').toISOString();

        mockRepo.findByEntityChronological.mockResolvedValue([
            { event_type: EventType.DispatchRunCreated, created_at: date1, metadata: { total_stops: 10 } },
            { event_type: EventType.DispatchApproved, created_at: date2 },
            { event_type: EventType.DispatchExecutionStarted, created_at: date3, metadata: { driver_id: 'driver-x' } }
        ]);

        const state = await service.replay(EntityType.DispatchRun, runId);

        expect(state.status).toBe('executing');
        expect(state.driver_id).toBe('driver-x');
        expect(state.total_stops).toBe(10);
        expect(state.approved_at).toBe(date2);
        expect(state.execution_started_at).toBe(date3);
    });

    it('should handle terminal state (DispatchCompleted)', async () => {
        const runId = 'run-completed';
        const date = new Date().toISOString();

        mockRepo.findByEntityChronological.mockResolvedValue([
            { event_type: EventType.DispatchRunCreated, created_at: date },
            { event_type: EventType.DispatchCompleted, created_at: date }
        ]);

        const state = await service.replay(EntityType.DispatchRun, runId);

        expect(state.status).toBe('completed');
    });

    it('should throw error if no events are found', async () => {
        mockRepo.findByEntityChronological.mockResolvedValue([]);

        await expect(service.replay(EntityType.DispatchRun, 'none'))
            .rejects.toThrow(/No event stream found/);
    });

    it('should correctly handle DispatchDraftSaved repeating events', async () => {
        const runId = 'run-draft';
        mockRepo.findByEntityChronological.mockResolvedValue([
            { event_type: EventType.DispatchRunCreated, created_at: 't1' },
            { event_type: EventType.DispatchDraftSaved, created_at: 't2', metadata: { version: 1 } },
            { event_type: EventType.DispatchDraftSaved, created_at: 't3', metadata: { version: 2 } }
        ]);

        const state = await service.replay(EntityType.DispatchRun, runId);

        expect(state.status).toBe('draft');
        expect(state.version).toBe(2);
        expect(state.last_draft_at).toBe('t3');
    });
});
