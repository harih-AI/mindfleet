import { supabase } from '../src/lib/supabase';

async function auditIsolation() {
    console.log('--- MindFleet Tenant Isolation Audit ---\n');

    // 1. Audit Tables
    const { data: tables, error: tableError } = await supabase.rpc('get_tables_with_rls');
    // If RPC doesn't exist, we fallback to raw query.
    // Let's use a simpler query to check existence of tenant_id and RLS.

    const auditQuery = `
        SELECT 
            t.table_name,
            EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_name = t.table_name AND column_name = 'tenant_id'
            ) as has_tenant_id,
            (SELECT rowsecurity FROM pg_tables WHERE tablename = t.table_name AND schemaname = 'public') as rls_enabled
        FROM information_schema.tables t
        WHERE t.table_schema = 'public' 
          AND t.table_type = 'BASE TABLE'
          AND t.table_name NOT IN ('migrations', 'schema_migrations');
    `;

    const { data: auditData, error } = await supabase.rpc('debug_sql', { query: auditQuery });

    if (error) {
        console.error('Audit failed:', error.message);
        // Fallback: list tables from supabase just to see what we have
        const { data: allTables } = await supabase.from('tenants').select('id').limit(1);
        console.log('Supabase connection ok, but RPC "debug_sql" missing.');
    } else {
        console.table(auditData);
    }

    // 2. Check auth_utils functions
    const funcQuery = `
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_schema = 'auth_utils';
    `;
    const { data: funcData } = await supabase.rpc('debug_sql', { query: funcQuery });
    if (funcData) {
        console.log('\nAuth Utils Functions:');
        console.table(funcData);
    }
}

auditIsolation();
