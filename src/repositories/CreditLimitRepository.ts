import { supabase } from '../lib/supabase';
import { CreditLimit } from '../types';

export class CreditLimitRepository {
    async findByTenantId(tenantId: string): Promise<CreditLimit[]> {
        const { data, error } = await supabase
            .from('credit_limits')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) throw error;
        return data as CreditLimit[];
    }

    async upsert(creditLimit: Omit<CreditLimit, 'id' | 'created_at' | 'updated_at'>): Promise<CreditLimit> {
        const { data, error } = await supabase
            .from('credit_limits')
            .upsert(creditLimit)
            .select()
            .single();

        if (error) throw error;
        return data as CreditLimit;
    }
}
