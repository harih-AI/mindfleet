import { supabase } from '../lib/supabase';
import { DispatchStop } from '../types';

export class DispatchStopRepository {
    async createMany(stops: Omit<DispatchStop, 'id' | 'created_at' | 'updated_at'>[]): Promise<void> {
        const { error } = await supabase
            .from('dispatch_stops')
            .insert(stops);

        if (error) {
            throw new Error(`Failed to create stops: ${error.message}`);
        }
    }

    async deleteByRunId(tenantId: string, runId: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_stops')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to delete stops: ${error.message}`);
        }
    }

    async activateByRunId(tenantId: string, runId: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_stops')
            .update({ execution_state: 'pending' })
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to activate stops: ${error.message}`);
        }
    }
}
