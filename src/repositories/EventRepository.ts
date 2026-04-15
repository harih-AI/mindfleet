import { supabase } from '../lib/supabase';
import { EventJournal } from '../types';

export class EventRepository {
    async log(event: Omit<EventJournal, 'id' | 'created_at'>): Promise<void> {
        const { error } = await supabase
            .from('event_journal')
            .insert({
                tenant_id: event.tenant_id,
                user_id: event.user_id,
                event_type: event.event_type,
                event_category: event.event_category,
                metadata: event.metadata
            });

        if (error) {
            // Log failure -> record error -> continue execution (per requirement)
            console.error('[AuditLog Error] Failed to write to event_journal:', error.message);
        }
    }

    async findByTenantId(tenantId: string, limit: number = 50): Promise<EventJournal[]> {
        const { data, error } = await supabase
            .from('event_journal')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('[AuditLog Error] Failed to fetch audit logs:', error.message);
            return [];
        }

        return data as EventJournal[];
    }

}
