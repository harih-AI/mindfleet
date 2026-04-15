import { supabase } from '../lib/supabase';
import { DispatchRun } from '../types';

export class DispatchRunRepository {
    async findByDate(tenantId: string, dispatchDate: string): Promise<DispatchRun | null> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('dispatch_date', dispatchDate)
            .single();

        if (error) return null;
        return data as DispatchRun;
    }

    async create(tenantId: string, dispatchDate: string, createdBy: string, objectiveConfig?: any, inputsHash: string = 'initial_draft'): Promise<DispatchRun> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .insert({
                tenant_id: tenantId,
                dispatch_date: dispatchDate,
                status: 'PLANNED',
                dispatch_version: 1,
                created_by_user_id: createdBy,
                inputs_hash: inputsHash,
                objective_config: objectiveConfig
            })
            .select('*')
            .single();

        if (error) {
            throw new Error(`Failed to create dispatch run: ${error.message}`);
        }

        return data as DispatchRun;
    }

    async findById(tenantId: string, id: string): Promise<DispatchRun | null> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .single();

        if (error) return null;
        return data as DispatchRun;
    }

    async list(tenantId: string, limit: number = 10): Promise<DispatchRun[]> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .select('*')
            .eq('tenant_id', tenantId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw new Error(`Failed to list dispatch runs: ${error.message}`);
        return data as DispatchRun[];
    }

    async delete(tenantId: string, id: string): Promise<void> {
        const { error } = await supabase
            .from('dispatch_runs')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('id', id);

        if (error) {
            throw new Error(`Failed to delete dispatch run: ${error.message}`);
        }
    }

    async updateStatus(tenantId: string, id: string, status: string, additionalData: any = {}): Promise<DispatchRun> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .update({
                status,
                ...additionalData
            })
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            throw new Error(`Failed to update dispatch run status to ${status}: ${error.message}`);
        }

        return data as DispatchRun;
    }

    async approve(tenantId: string, id: string, userId: string): Promise<DispatchRun> {
        return this.updateStatus(tenantId, id, 'APPROVED', {
            approved_by_user_id: userId,
            approved_at: new Date().toISOString(),
            locked_at: new Date().toISOString()
        });
    }

    async startExecution(tenantId: string, id: string): Promise<DispatchRun> {
        return this.updateStatus(tenantId, id, 'IN_PROGRESS', {
            execution_started_at: new Date().toISOString()
        });
    }

    async complete(tenantId: string, id: string): Promise<DispatchRun> {
        return this.updateStatus(tenantId, id, 'COMPLETED', {
            completed_at: new Date().toISOString()
        });
    }

    async cancel(tenantId: string, id: string): Promise<DispatchRun> {
        return this.updateStatus(tenantId, id, 'CANCELLED');
    }
}
