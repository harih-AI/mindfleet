import { supabase } from '../src/lib/supabase';

async function verifySchema() {
    console.log('--- Schema Verification ---');

    // Check users
    const { data: userData, error: userError } = await supabase.from('users').select('id, email, password_hash').limit(1);
    console.log('Table users (password_hash): ' + (userError ? '❌ MISSING (' + userError.message + ')' : '✅ OK'));

    // Check tenants
    const { data: tenantData, error: tenantError } = await supabase.from('tenants').select('id, plan_id, slug').limit(1);
    console.log('Table tenants (plan_id, slug): ' + (tenantError ? '❌ MISSING (' + tenantError.message + ')' : '✅ OK'));

    // Check staff_profiles
    const { data: staffData, error: staffError } = await supabase.from('staff_profiles').select('id, staff_code').limit(1);
    console.log('Table staff_profiles (staff_code): ' + (staffError ? '❌ MISSING (' + staffError.message + ')' : '✅ OK'));

    // Check event_journal
    const { data: eventData, error: eventError } = await supabase.from('event_journal').select('id').limit(1);
    console.log('Table event_journal: ' + (eventError ? '❌ MISSING (' + eventError.message + ')' : '✅ OK'));

    console.log('--- Verification Complete ---');
}

verifySchema();
