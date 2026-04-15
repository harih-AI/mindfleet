import { EventJournalService } from './EventJournalService';
import { EventType, EventCategory, EntityType } from '../constants/events';
import { supabase } from '../lib/supabase';

export interface AbuseCheckResult {
    isAbusive: boolean;
    reason?: string;
}

export class AIAbuseDetectionService {
    private readonly MAX_PER_MINUTE = 30;
    private readonly MAX_PER_HOUR = 500;

    constructor(private eventJournal: EventJournalService) {}

    /**
     * Detects abnormal AI usage patterns for a tenant and user.
     */
    async checkAbuse(tenantId: string, userId: string): Promise<AbuseCheckResult> {
        // 1. Rate Check (Minute)
        const minuteAgo = new Date(Date.now() - 60000).toISOString();
        const { count: minCount, error: minError } = await supabase
            .from('event_journal')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', tenantId)
            .eq('event_type', EventType.AIRequestReceived)
            .gte('created_at', minuteAgo);

        if (minCount && minCount >= this.MAX_PER_MINUTE) {
            await this.logAbuse(tenantId, userId, minCount, this.MAX_PER_MINUTE, 'minute_limit_exceeded');
            return { isAbusive: true, reason: 'rate_limit_exceeded: too many requests per minute' };
        }

        // 2. Rate Check (Hour)
        const hourAgo = new Date(Date.now() - 3600000).toISOString();
        const { count: hrCount, error: hrError } = await supabase
            .from('event_journal')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', tenantId)
            .eq('event_type', EventType.AIRequestReceived)
            .gte('created_at', hourAgo);

        if (hrCount && hrCount >= this.MAX_PER_HOUR) {
            await this.logAbuse(tenantId, userId, hrCount, this.MAX_PER_HOUR, 'hour_limit_exceeded');
            return { isAbusive: true, reason: 'rate_limit_exceeded: too many requests per hour' };
        }

        return { isAbusive: false };
    }

    private async logAbuse(tenantId: string, userId: string, currentRate: number, limit: number, reason: string) {
        try {
            await this.eventJournal.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                event_type: EventType.AIAbuseDetected,
                event_category: EventCategory.AIGateway,
                entity_type: EntityType.AIRequest,
                entity_id: 'abuse_detection_event',
                metadata: {
                    reason,
                    tenant_id: tenantId,
                    request_rate: currentRate,
                    limit: limit
                }
            });
        } catch (error) {
            console.error('[Abuse Detection] Failed to log abuse event:', error);
        }
    }
}
