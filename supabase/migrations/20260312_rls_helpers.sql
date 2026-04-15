-- ==========================================
-- MindFleet Core: RLS Session Helpers
-- ==========================================

CREATE OR REPLACE FUNCTION public.set_session_context(u_id UUID, t_id UUID, u_role TEXT)
RETURNS void AS $$
BEGIN
    PERFORM set_config('app.user_id', u_id::TEXT, true);
    PERFORM set_config('app.tenant_id', t_id::TEXT, true);
    PERFORM set_config('app.role', u_role, true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update auth_utils functions to use these session variables
CREATE SCHEMA IF NOT EXISTS auth_utils;

CREATE OR REPLACE FUNCTION auth_utils.get_current_user_id()
RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.user_id', true), '')::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION auth_utils.get_current_tenant_id()
RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.tenant_id', true), '')::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION auth_utils.get_current_role()
RETURNS TEXT AS $$
BEGIN
    RETURN current_setting('app.role', true);
END;
$$ LANGUAGE plpgsql STABLE;
