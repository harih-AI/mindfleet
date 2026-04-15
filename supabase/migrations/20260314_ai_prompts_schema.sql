-- 20260314_ai_prompts_schema.sql

CREATE TABLE IF NOT EXISTS public.ai_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NULL REFERENCES public.tenants(id) ON DELETE CASCADE, -- NULL means global prompt
    prompt_name TEXT NOT NULL,
    prompt_version INTEGER NOT NULL DEFAULT 1,
    prompt_template TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(prompt_name, prompt_version, tenant_id)
);

-- Index for prompt retrieval
CREATE INDEX IF NOT EXISTS idx_ai_prompts_name_version ON public.ai_prompts(prompt_name, prompt_version);
CREATE INDEX IF NOT EXISTS idx_ai_prompts_active ON public.ai_prompts(is_active);

-- Enable RLS
ALTER TABLE public.ai_prompts ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation and Global Prompt Accessibility
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_prompts' AND policyname = 'Users can view their tenant or global prompts'
    ) THEN
        CREATE POLICY "Users can view their tenant or global prompts"
            ON public.ai_prompts FOR SELECT
            USING (
                tenant_id IS NULL 
                OR tenant_id = (current_setting('app.current_tenant_id', true))::uuid
            );
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'ai_prompts' AND policyname = 'Admins can manage prompts'
    ) THEN
        CREATE POLICY "Admins can manage prompts"
            ON public.ai_prompts FOR ALL
            USING (
                -- Assuming platform_admin or specific owner-level access
                (current_setting('app.current_user_role', true) IN ('OWNER', 'ADMIN', 'platform_admin'))
            );
    END IF;
END $$;
