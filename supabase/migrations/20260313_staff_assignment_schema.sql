-- ==========================================
-- MindFleet Core: Staff Assignment Schema
-- ==========================================

-- 1. Patch staff_profiles with capacity and role
ALTER TABLE public.staff_profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'delivery_staff',
ADD COLUMN IF NOT EXISTS max_stops INTEGER DEFAULT 20;

-- Update existing staff roles to be safe
UPDATE public.staff_profiles SET role = 'delivery_staff' WHERE role IS NULL;

-- 2. Drop or modify existing dispatch_assignments to support clusters
-- The user spec asks for staff_id and cluster_id
ALTER TABLE public.dispatch_assignments 
ADD COLUMN IF NOT EXISTS staff_id UUID REFERENCES public.staff_profiles(id),
ADD COLUMN IF NOT EXISTS cluster_id TEXT; -- Mapping to H3 index or cluster_uuid

-- 3. Create a clean mapping table specifically for staff assignments if we want to avoid cluttering old one
-- However, user said "may be persisted in dispatch_assignments"
-- Let's ensure columns exist.

-- 4. Indexes
CREATE INDEX IF NOT EXISTS idx_staff_profiles_role ON public.staff_profiles(tenant_id, role, status);
CREATE INDEX IF NOT EXISTS idx_dispatch_assignments_staff ON public.dispatch_assignments(tenant_id, staff_id);

-- 5. Reload Schema Cache
NOTIFY pgrst, 'reload schema';
