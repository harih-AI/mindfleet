import { supabase } from '../lib/supabase';
import { DispatchAssignment } from '../types';

export class DispatchAssignmentRepository {
    async createMany(assignments: Omit<DispatchAssignment, 'id' | 'created_at' | 'updated_at'>[]): Promise<DispatchAssignment[]> {
        const { data, error } = await supabase
            .from('dispatch_assignments')
            .insert(assignments)
            .select();

        if (error) {
            throw new Error(`Failed to create assignments: ${error.message}`);
        }
        return data as DispatchAssignment[];
    }

    async deleteByRunId(tenantId: string, runId: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_assignments')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to delete assignments: ${error.message}`);
        }
    }

    async activateByRunId(tenantId: string, runId: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_assignments')
            .update({ status: 'active' })
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) {
            throw new Error(`Failed to activate assignments: ${error.message}`);
        }
    }

    async findByRunId(tenantId: string, runId: string): Promise<any[]> {
        const { data, error } = await supabase
            .from('dispatch_assignments')
            .select('*, staff_profiles(id, max_stops, status, role)')
            .eq('tenant_id', tenantId)
            .eq('dispatch_run_id', runId);

        if (error) return [];
        return data ?? [];
    }
}
