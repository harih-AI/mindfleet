import { FastifyRequest } from 'fastify';
import { TenantUsageRepository } from '../repositories/TenantUsageRepository';

export function createUsageTelemetryMiddleware(
    usageRepo: { increment: (tId: string, mKey: string, inc: number) => Promise<void> }
) {
    return async function(request: FastifyRequest) {
        if (!request.tenantContext) return;

        const { tenant_id } = request.tenantContext;

        try {
            usageRepo.increment(tenant_id, 'api_requests_total', 1).catch(err => {
                console.error('[Telemetry Middleware] Failed to track request:', err.message);
            });
        } catch (error) {
            console.error('[Telemetry Middleware] Error:', error);
        }
    };
}

// Default instance for app usage
export const usageTelemetryMiddleware = createUsageTelemetryMiddleware(new TenantUsageRepository());
