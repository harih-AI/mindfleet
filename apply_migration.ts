import { supabase } from './src/lib/supabase';

async function applyMigration() {
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';

    console.log('1. Adding role and max_stops columns to staff_profiles...');
    const { error: alterError } = await supabase.rpc('exec_sql', {
        query: `
            ALTER TABLE public.staff_profiles 
            ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'delivery_staff',
            ADD COLUMN IF NOT EXISTS max_stops INTEGER DEFAULT 20;
            UPDATE public.staff_profiles SET role = 'delivery_staff', max_stops = 20 WHERE role IS NULL;
            NOTIFY pgrst, 'reload schema';
        `
    });

    if (alterError) {
        console.error('RPC not available, trying individual updates differently:', alterError.message);
        console.log('\nFalling back: update staff without role column, service will use default capacity...');
        return;
    }

    console.log('   ✓ SQL applied');

    console.log('\n2. Verifying staff now...');
    const { data: staff } = await supabase
        .from('staff_profiles')
        .select('id, full_name, role, max_stops, status')
        .eq('tenant_id', tenantId);
    console.log('Staff:', JSON.stringify(staff, null, 2));
}

applyMigration().catch(console.error);
