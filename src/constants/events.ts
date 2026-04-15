export enum EventType {
    TenantCreated = 'TenantCreated',
    TenantSuspended = 'TenantSuspended',
    DispatchRunCreated = 'DispatchRunCreated',
    DispatchApproved = 'DispatchApproved',
    DispatchExecutionStarted = 'DispatchExecutionStarted',
    DispatchExecutionCompleted = 'DispatchExecutionCompleted',
    InventoryAllocated = 'InventoryAllocated',
    InventoryAdjusted = 'InventoryAdjusted',
    InvoiceGenerated = 'InvoiceGenerated',
    PaymentRecorded = 'PaymentRecorded',
    DispatchDraftSaved = 'DispatchDraftSaved',
    DispatchCompleted = 'DispatchCompleted',
    AIRequestReceived = 'AIRequestReceived',
    AIRequestRetry = 'AIRequestRetry',
    AIResponseFiltered = 'AIResponseFiltered',
    AIAbuseDetected = 'AIAbuseDetected'
}

export enum EventCategory {
    Tenant = 'TENANT',
    Dispatch = 'DISPATCH',
    Inventory = 'INVENTORY',
    Billing = 'BILLING',
    System = 'SYSTEM',
    Access = 'ACCESS',
    AIGateway = 'AI_GATEWAY',
    Config = 'CONFIG',
    Lifecycle = 'LIFECYCLE'
}

export enum EntityType {
    Tenant = 'tenant',
    User = 'user',
    DispatchRun = 'dispatch_run',
    InventoryBatch = 'inventory_batch',
    Invoice = 'invoice',
    Payment = 'payment',
    AIRequest = 'ai_request',
    Staff = 'staff'
}
