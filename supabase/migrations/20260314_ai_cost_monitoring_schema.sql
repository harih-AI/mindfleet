-- 20260314_ai_cost_monitoring_schema.sql

ALTER TABLE public.ai_usage 
ADD COLUMN IF NOT EXISTS request_cost DECIMAL(18, 10) DEFAULT 0,
ADD COLUMN IF NOT EXISTS provider_cost DECIMAL(18, 10) DEFAULT 0,
ADD COLUMN IF NOT EXISTS billing_timestamp TIMESTAMPTZ DEFAULT NOW();

-- Index for cost aggregations
CREATE INDEX IF NOT EXISTS idx_ai_usage_request_cost ON public.ai_usage(request_cost);
CREATE INDEX IF NOT EXISTS idx_ai_usage_billing_timestamp ON public.ai_usage(billing_timestamp);
