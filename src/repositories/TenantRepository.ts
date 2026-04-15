import { supabase } from '../lib/supabase';
import { Tenant, TenantSettings } from '../types';

export class TenantRepository {
    async findById(tenantId: string): Promise<Tenant | null> {
        const { data, error } = await supabase
            .from('tenants')
            .select('*')
            .eq('id', tenantId)
            .single();

        if (error) return null;
        return data as Tenant;
    }

    async getSettings(tenantId: string): Promise<TenantSettings | null> {
        const { data, error } = await supabase
            .from('tenant_settings')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error || !data || data.length === 0) return null;
        return data[0] as TenantSettings;
    }

    async create(tenant: { name: string; slug: string; status: string; plan_id?: string }): Promise<Tenant> {
        const { data, error } = await supabase
            .from('tenants')
            .insert(tenant)
            .select()
            .single();

        if (error) throw error;
        return data as Tenant;
    }

    async update(tenantId: string, updates: Partial<Tenant>): Promise<void> {
        const { error } = await supabase
            .from('tenants')
            .update(updates)
            .eq('id', tenantId);

        if (error) throw error;
    }

    async updateStatus(tenantId: string, status: Tenant['status']): Promise<void> {
        await this.update(tenantId, { status });
    }

    async findBySlug(slug: string): Promise<Tenant | null> {
        const { data, error } = await supabase
            .from('tenants')
            .select('*')
            .eq('slug', slug)
            .single();

        if (error) return null;
        return data as Tenant;
    }
}
