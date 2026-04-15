import { supabase } from '../lib/supabase';
import { TenantMembership, User } from '../types';

export class MembershipRepository {
    async findByUserId(userId: string): Promise<TenantMembership[]> {
        const { data, error } = await supabase
            .from('tenant_memberships')
            .select('*')
            .eq('user_id', userId);

        if (error) return [];
        return data as TenantMembership[];
    }

    async findByTenantId(tenantId: string): Promise<TenantMembership[]> {
        const { data, error } = await supabase
            .from('tenant_memberships')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as TenantMembership[];
    }

    async findMembership(tenantId: string, userId: string): Promise<TenantMembership | null> {
        const { data, error } = await supabase
            .from('tenant_memberships')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('user_id', userId)
            .single();

        if (error) return null;
        return data as TenantMembership;
    }

    async create(membership: Partial<TenantMembership>): Promise<TenantMembership | null> {
        const { data, error } = await supabase
            .from('tenant_memberships')
            .insert(membership)
            .select()
            .single();

        if (error) throw error;
        return data as TenantMembership;
    }

    async delete(membershipId: string): Promise<void> {
        const { error } = await supabase
            .from('tenant_memberships')
            .delete()
            .eq('id', membershipId);

        if (error) throw error;
    }
}
