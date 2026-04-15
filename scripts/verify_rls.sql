-- ========================================================
-- RLS Verification Queries for MindFleet Isolation Audit
-- ========================================================

-- 1. Check all tables and their RLS status
SELECT 
    tablename, 
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Check for missing tenant_id columns in known tenant-scoped tables
WITH expected_tables AS (
    SELECT unnest(ARRAY[
        'tenants', 
        'tenant_memberships', 
        'staff_profiles', 
        'shops', 
        'vehicles', 
        'sku_catalog', 
        'tenant_configs', 
        'usage_counters', 
        'feature_flags',
        'event_journal',
        'tenant_settings'
    ]) as table_name
)
SELECT 
    et.table_name,
    CASE 
        WHEN c.column_name IS NULL THEN 'MISSING tenant_id'
        ELSE 'OK'
    END as tenant_id_status
FROM expected_tables et
LEFT JOIN information_schema.columns c 
    ON et.table_name = c.table_name 
    AND c.column_name = 'tenant_id' 
    AND c.table_schema = 'public'
ORDER BY et.table_name;

-- 3. Verify RLS Policies for all tables
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd, 
    qual as using_expression, 
    with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename;

-- 4. Verify Identity Helper Functions
SELECT 
    n.nspname as schema_name,
    p.proname as function_name,
    pg_get_function_arguments(p.oid) as args,
    pg_get_functiondef(p.oid) as definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname IN ('auth_utils', 'public')
  AND p.proname IN ('get_current_tenant_id', 'get_current_user_id', 'get_current_role');
