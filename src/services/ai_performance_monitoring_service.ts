import { EventJournalService } from './EventJournalService';
import { EventType, EventCategory, EntityType } from '../constants/events';

export interface PerformanceMetric {
    tenant_id: string;
    provider: string;
    model: string;
    latency_ms: number;
    status: 'success' | 'error';
    error_message?: string;
}

export class AIPerformanceMonitoringService {
    constructor(private readonly eventJournal: EventJournalService) {}

    /**
     * Measure and track the performance of an AI request.
     */
    async trackPerformance(metric: PerformanceMetric): Promise<void> {
        try {
            await this.eventJournal.logEvent({
                tenant_id: metric.tenant_id,
                user_id: 'system_monitor',
                event_type: 'AIPerformanceMetricOccurred', // Generic performance-specific event type
                event_category: EventCategory.AIGateway,
                entity_type: EntityType.AIRequest,
                entity_id: 'monitoring_event',
                metadata: {
                    latency_ms: metric.latency_ms,
                    provider: metric.provider,
                    model: metric.model,
                    status: metric.status,
                    error_message: metric.error_message,
                    timestamp: new Date().toISOString()
                }
            });
            
            // Console output for observability dashboards
            console.info(`[AI Performance] ${metric.provider}/${metric.model} - ${metric.latency_ms}ms - Status: ${metric.status}`);
        } catch (error: any) {
            console.error('[AI Performance Monitor] Failed to log performance metric:', error.message);
        }
    }
}
