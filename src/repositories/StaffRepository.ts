import { supabase } from '../lib/supabase';
import { StaffProfile } from '../types';

export class StaffRepository {
    async findByTenantAndUserId(tenantId: string, userId: string): Promise<StaffProfile | null> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('user_id', userId)
            .single();

        if (error) return null;
        return data as StaffProfile;
    }

    async findByCode(tenantId: string, staffCode: string): Promise<StaffProfile | null> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('staff_code', staffCode)
            .single();

        if (error) return null;
        return data as StaffProfile;
    }

    async findByTenantId(tenantId: string): Promise<StaffProfile[]> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('tenant_id', tenantId);

        if (error) return [];
        return data as StaffProfile[];
    }

    // Confirmed schema columns only: full_name, phone, staff_code, status, user_id
    // NOTE: 'role' and 'max_stops' are NOT in the canonical schema — do not send them.
    async findActiveDeliveryStaff(tenantId: string): Promise<StaffProfile[]> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('tenant_id', tenantId)
            .eq('status', 'ACTIVE');

        if (error) return [];
        return data as StaffProfile[];
    }

    async create(profile: {
        tenant_id: string;
        full_name: string;
        user_id?: string;
        phone?: string;
        staff_code?: string;
        status?: 'ACTIVE' | 'INACTIVE';
    }): Promise<StaffProfile> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .insert({
                tenant_id: profile.tenant_id,
                full_name: profile.full_name,
                user_id: profile.user_id || null,
                phone: profile.phone || null,
                staff_code: profile.staff_code || null,
                status: profile.status || 'ACTIVE'
            })
            .select()
            .single();

        if (error) throw error;
        return data as StaffProfile;
    }

    async bulkUpsert(tenantId: string, staffList: any[]): Promise<void> {
        if (!staffList || staffList.length === 0) return;

        // Only columns confirmed in canonical schema
        // NOTE: 'daily_stop_capacity' from the UI has no DB column — it is ignored here.
        // It should be stored as metadata in tenant_settings.settings.resources only.
        const rows = staffList.map((s, idx) => {
            const fullName = s.name || s.full_name || s['Staff Name'] || `Staff ${idx + 1}`;
            const staffCode = s.staff_code || s.staffCode
                || `STAFF-${fullName.toUpperCase().replace(/\s+/g, '-').substring(0, 10)}-${idx + 1}`;

            return {
                tenant_id: tenantId,
                full_name: fullName,
                phone: s.phone || null,
                staff_code: staffCode,
                status: 'ACTIVE' as const
            };
        });

        const { error } = await supabase
            .from('staff_profiles')
            .upsert(rows, { onConflict: 'tenant_id,staff_code' });

        if (error) throw error;
    }

    async update(tenantId: string, id: string, profile: Partial<StaffProfile>): Promise<StaffProfile> {
        const { data, error } = await supabase
            .from('staff_profiles')
            .update(profile)
            .eq('tenant_id', tenantId)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as StaffProfile;
    }

    async delete(tenantId: string, id: string): Promise<void> {
        const { error } = await supabase
            .from('staff_profiles')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('id', id);

        if (error) throw error;
    }
}
