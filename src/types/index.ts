export interface Tenant {
    id: string;
    name: string;
    domain?: string;
    slug: string;
    status: 'active' | 'suspended' | 'pending' | 'REGISTERED' | 'READY' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED' | 'CLOSED';
    plan_id?: string;
    suspended_at?: string;
    archived_at?: string;
    created_at: string;
    updated_at: string;
}

export interface User {
    id: string;
    email: string;
    full_name?: string;
    avatar_url?: string;
    password_hash?: string;
    created_at: string;
}

export interface TenantMembership {
    id: string;
    tenant_id: string;
    user_id: string;
    role: string | 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
    status: string | 'active' | 'inactive' | 'ACTIVE' | 'INVITED' | 'SUSPENDED' | 'REMOVED';
    created_at: string;
    updated_at: string;
}

export interface StaffProfile {
    id: string;
    tenant_id: string;
    user_id?: string;
    staff_code?: string;
    full_name: string;
    phone?: string;
    status: 'ACTIVE' | 'INACTIVE';
    created_at: string;
    updated_at: string;
}

export interface StaffAssignment {
    id: string;
    tenant_id: string;
    dispatch_run_id: string;
    staff_id: string;
    cluster_id: string;
    created_at: string;
    updated_at: string;
}

export interface TenantSettings {
    id: string;
    tenant_id: string;
    dispatch_policy?: Record<string, any>;
    feature_flags?: Record<string, any>;
    settings: Record<string, any>;
    created_at: string;
    updated_at: string;
}

export type EventCategory = 'TENANT' | 'DISPATCH' | 'INVENTORY' | 'BILLING' | 'SYSTEM' | 'ACCESS' | 'AI_GATEWAY' | 'CONFIG' | 'LIFECYCLE';

export interface EventJournal {
    id: string;
    tenant_id?: string;
    user_id?: string | null;
    event_type: string;
    event_category?: EventCategory | string;
    entity_type?: string;
    entity_id?: string;
    metadata: Record<string, any>;
    created_at: string;
}

export interface IdentityMeResponse {
    user: Omit<User, 'password_hash'>;
    tenant_membership: TenantMembership;
    tenant: Tenant;
    staff_profile: StaffProfile | null;
}

export interface LoginResponse {
    token: string;
    user: Omit<User, 'password_hash'>;
    memberships: Array<{ tenant_id: string; role: string }>;
}

export interface JwtPayload {
    user_id: string;
    email: string;
    iat?: number;
    exp?: number;
}

export interface UsageCounter {
    id: string;
    tenant_id: string;
    shops_count: number;
    vehicles_count: number;
    dispatch_runs: number;
    created_at: string;
    updated_at: string;
}

export interface Shop {
    id: string;
    tenant_id: string;
    name: string;
    status: 'active' | 'inactive' | 'suspended' | 'deleted' | 'ACTIVE' | 'INACTIVE';
    geo_lat: number;
    geo_lng: number;
    cadence?: string | null;
    registry_initialized: boolean;
    created_at: string;
    updated_at: string;
    address?: string;
    phone?: string;
}

export interface ShopCadence {
    id: string;
    tenant_id: string;
    shop_id: string;
    cadence_type: 'daily' | 'alternate_day' | 'weekly' | 'custom';
    day_of_week?: number;
    custom_config?: any;
    created_at: string;
    updated_at: string;
}

export interface CreditLimit {
    id: string;
    tenant_id: string;
    shop_id: string;
    credit_hold: boolean;
    credit_limit: number;
    current_balance: number;
    created_at: string;
    updated_at: string;
}

export interface Sku {
    id: string;
    tenant_id: string;
    sku_code: string | null;
    name: string;
    uom: 'L' | 'ML' | 'KG' | 'G' | 'PCS';
    pack_size: number | null;
    tax_code: string | null;
    is_active: boolean;
    is_perishable: boolean;
    shelf_life_days: number | null;
    created_at: string;
    updated_at: string;
}

export interface DispatchLineItem {
    id: string;
    tenant_id: string;
    dispatch_run_id: string;
    shop_id: string;
    sku_id: string;
    quantity: number;
    created_at: string;
    updated_at: string;
}

export interface OnboardingProgress {
    id: string;
    tenant_id: string;
    current_step: string;
    completed_steps: string[];
    updated_at: string;
}

export interface TenantConfig {
    id: string;
    tenant_id: string;
    config_key: string;
    config_value: any;
    created_at: string;
    updated_at: string;
}

export interface FeatureFlag {
    id: string;
    tenant_id: string;
    flag_key: string;
    flag_value: boolean;
    created_at: string;
    updated_at: string;
}

export interface TenantContext {
    user_id: string;
    tenant_id: string;
    role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
    email: string;
}

export interface TenantUsageMetric {
    id: string;
    tenant_id: string;
    metric_key: string;
    metric_value: number;
    updated_at: string;
}

export interface DispatchRun {
    id: string;
    tenant_id: string;
    dispatch_date: string;
    status: 'PLANNED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'draft' | 'planning' | 'finalized' | 'approved' | 'executing' | 'EXECUTING';
    dispatch_version: number;
    inputs_hash: string;
    objective_config?: any;
    created_by_user_id: string;
    approved_by_user_id?: string;
    created_at: string;
    updated_at: string;
    locked_at?: string;
    started_at?: string;
    approved_at?: string;
    completed_at?: string;
    execution_started_at?: string;
}

export interface DispatchAssignment {
    id: string;
    tenant_id: string;
    dispatch_run_id: string;
    dispatch_version: number;
    staff_id: string;
    stops_count: number;
    distance_est_km?: number;
    sla_risk_score?: number;
    status: string;
    created_at: string;
    updated_at: string;
}

export interface DispatchStop {
    id: string;
    tenant_id: string;
    dispatch_run_id: string;
    assignment_id: string;
    dispatch_version: number;
    shop_id: string;
    stop_order: number;
    execution_state: string;
    created_at: string;
    updated_at: string;
}

export interface InventoryBatch {
    id: string;
    tenant_id: string;
    warehouse_id: string;
    sku_id: string;
    batch_number: string;
    quantity: number;
    remaining_quantity: number;
    expiry_date: string;
    status: 'active' | 'expired' | 'depleted';
    created_at: string;
    updated_at: string;
}

export interface InventoryAllocation {
    id: string;
    tenant_id: string;
    dispatch_run_id: string;
    sku_id: string;
    batch_id: string;
    allocated_quantity: number;
    created_at: string;
}

export interface Invoice {
    id: string;
    tenant_id: string;
    shop_id: string;
    dispatch_run_id: string;
    invoice_number: string;
    total_amount: number;
    paid_amount: number;
    payment_status: 'unpaid' | 'partial' | 'paid';
    status: 'generated' | 'cancelled';
    created_at: string;
}

export interface InvoiceLineItem {
    id: string;
    tenant_id: string;
    invoice_id: string;
    sku_id: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    created_at: string;
}

export interface Payment {
    id: string;
    tenant_id: string;
    invoice_id: string;
    payment_amount: number;
    payment_method: string;
    payment_reference?: string;
    payment_date: string;
    created_by?: string;
    created_at: string;
}

export interface AIUsage {
    id: string;
    tenant_id: string;
    user_id: string;
    request_id: string;
    model: string;
    provider: string;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    request_cost?: number;
    provider_cost?: number;
    billing_timestamp?: string;
    created_at: string;
}

export interface AIUsageMonthlySummary {
    id: string;
    tenant_id: string;
    usage_month: string;
    total_requests: number;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    total_cost?: number;
    created_at: string;
    updated_at: string;
}

export interface AIPrompt {
    id: string;
    tenant_id: string | null;
    prompt_name: string;
    prompt_version: number;
    prompt_template: string;
    description: string | null;
    is_active: boolean;
    created_at: string;
}

export interface AIPromptLog {
    id: string;
    tenant_id: string;
    user_id: string;
    request_id: string;
    model: string;
    provider: string;
    prompt_text: string;
    response_text: string;
    request_metadata: any;
    created_at: string;
}

export type MessageRole = 'user' | 'assistant' | 'system';

export interface AIConversationMessage {
    id: string;
    tenant_id: string;
    user_id: string;
    conversation_id: string;
    message_role: MessageRole;
    message_content: string;
    metadata?: any;
    created_at: string;
}

export interface BusinessProfile {
    business_name: string;
    company_slug: string;
    industry_type: string;
    warehouse_location: string;
    shops: number;
    staff: number;
    vehicles: number;
    daily_capacity: number;
}

export interface OnboardingStateResponse {
    step: number;
    completed: boolean;
    sessionStartedAt: string;
    stepStartedAt: string | null;
    profile: BusinessProfile;
    network: any;
    inventory: any;
    resources: any;
    simulation: any;
    lastSyncedAt: string;
    hydrationStatus: 'hydrated' | 'idle' | 'error' | 'loading';
    syncStatus: 'saved' | 'idle' | 'error' | 'saving';
}

// Legacy alias for backward compatibility with older services
export interface SkuCatalog extends Sku {
    unit_price?: number;
    catalog_initialized?: boolean;
    default_dispatch_qty?: number;
}

export type SignalSeverity = 'info' | 'warning' | 'critical' | 'INFO' | 'WARNING' | 'CRITICAL';
export type SignalStatus = 'DETECTED' | 'SURFACED' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ARCHIVED';

export interface OperationalSignalItem {
    id: string;
    signal_id?: string;
    title: string;
    severity: SignalSeverity | string;
    message: string;
    description?: string;
    time?: string;
    created_at: string;
    entityReference?: {
        label: string;
        id?: string;
    };
    suggestedAction?: string;
    href?: string;
    status?: SignalStatus | string;
    metadata?: Record<string, any>;
}
