import { EventJournalRepository } from '../repositories/EventJournalRepository';
import { EventType, EntityType } from '../constants/events';

export class EventReplayEngine {
    constructor(private eventJournalRepo: EventJournalRepository) {}

    /**
     * Reconstruct entity state using events in chronological order.
     */
    async replay(entityType: string, entityId: string): Promise<any> {
        // 1. Fetch events chronologically (ASC)
        const events = await this.eventJournalRepo.findByEntityChronological(entityType, entityId);

        if (!events || events.length === 0) {
            throw new Error(`No event stream found for ${entityType} ${entityId}`);
        }

        // 2. Initial State
        let state: any = {
            id: entityId,
            type: entityType
        };

        // 3. Replay Logic
        for (const event of events) {
            state = this.applyStateTransition(state, event);
        }

        return state;
    }

    private applyStateTransition(state: any, event: any): any {
        const { event_type, metadata, created_at } = event;

        // Dispatch Run State Transitions
        if (state.type === EntityType.DispatchRun) {
            switch (event_type) {
                case EventType.DispatchRunCreated:
                    state.status = 'draft';
                    state.created_at = created_at;
                    break;
                case EventType.DispatchDraftSaved:
                    state.status = 'draft';
                    state.last_draft_at = created_at;
                    break;
                case EventType.DispatchApproved:
                    state.status = 'approved';
                    state.approved_at = created_at;
                    break;
                case EventType.DispatchExecutionStarted:
                    state.status = 'executing';
                    state.execution_started_at = created_at;
                    break;
                case EventType.DispatchCompleted:
                    state.status = 'completed';
                    state.completed_at = created_at;
                    break;
            }
        }

        // Merge relevant metadata into state
        if (metadata) {
            state = { ...state, ...metadata };
        }

        return state;
    }
}
