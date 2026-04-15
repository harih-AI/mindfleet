import { supabase } from '../lib/supabase';
import { EventJournal } from '../types';

export class EventJournalRepository {
    async create(event: Omit<EventJournal, 'id' | 'created_at'>): Promise<EventJournal> {
        const { data, error } = await supabase
            .from('event_journal')
            .insert(event)
            .select()
            .single();

        if (error) {
            throw new Error(`Failed to log event: ${error.message}`);
        }

        return data as EventJournal;
    }

    async findByEntity(entityType: string, entityId: string): Promise<EventJournal[]> {
        const { data, error } = await supabase
            .from('event_journal')
            .select('*')
            .eq('entity_type', entityType)
            .eq('entity_id', entityId)
            .order('created_at', { ascending: false });

        if (error) return [];
        return (data || []) as EventJournal[];
    }

    async findByEntityChronological(entityType: string, entityId: string): Promise<EventJournal[]> {
        const { data, error } = await supabase
            .from('event_journal')
            .select('*')
            .eq('entity_type', entityType)
            .eq('entity_id', entityId)
            .order('created_at', { ascending: true });

        if (error) return [];
        return (data || []) as EventJournal[];
    }

    async findWithFilters(filters: {
        tenant_id: string;
        event_type?: string;
        event_category?: string;
        entity_type?: string;
        start_date?: string;
        end_date?: string;
    }): Promise<EventJournal[]> {
        let query = supabase
            .from('event_journal')
            .select('*')
            .eq('tenant_id', filters.tenant_id);

        if (filters.event_type) {
            query = query.eq('event_type', filters.event_type);
        }
        if (filters.event_category) {
            query = query.eq('event_category', filters.event_category);
        }
        if (filters.entity_type) {
            query = query.eq('entity_type', filters.entity_type);
        }
        if (filters.start_date) {
            query = query.gte('created_at', filters.start_date);
        }
        if (filters.end_date) {
            query = query.lte('created_at', filters.end_date);
        }

        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
            throw new Error(`Failed to fetch filtered events: ${error.message}`);
        }

        return (data || []) as EventJournal[];
    }
}
