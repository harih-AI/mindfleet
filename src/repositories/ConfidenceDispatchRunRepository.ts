import { supabase } from '../lib/supabase';
import { DispatchRun } from '../types';

export class ConfidenceDispatchRunRepository {
    async findById(tenantId: string, runId: string): Promise<DispatchRun | null> {
        const { data, error } = await supabase
            .from('dispatch_runs')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('id', runId)
            .single();

        if (error) return null;
        return data as DispatchRun;
    }

    async saveConfidenceScore(
        tenantId: string,
        runId: string,
        score: number,
        components: Record<string, number>
    ): Promise<void> {
        const { error } = await supabase
            .from('dispatch_runs')
            .update({
                confidence_score: score,
                confidence_components: components
            })
            .eq('tenant_id', tenantId)
            .eq('id', runId);

        if (error) {
            throw new Error(`Failed to save confidence score: ${error.message}`);
        }
    }
}
