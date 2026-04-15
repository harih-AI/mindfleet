import { FastifyRequest, FastifyReply } from 'fastify';
import { AIPerformanceMonitoringService, PerformanceMetric } from '../services/ai_performance_monitoring_service';

/**
 * AI Performance Monitoring Middleware
 * 
 * Intercepts AI requests to measure latency and track model performance.
 */
export async function aiPerformanceMonitoringMiddleware(
    request: FastifyRequest,
    reply: FastifyReply,
    monitoringService: AIPerformanceMonitoringService,
    next: () => Promise<any>
) {
    const startTime = Date.now();
    const tenantContext = (request as any).tenantContext;
    const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

    if (!tenantId) {
        return await next();
    }

    try {
        const response = await next();
        const duration = Date.now() - startTime;
        
        const metric: PerformanceMetric = {
            tenant_id: tenantId as string,
            provider: response?.provider || 'unknown',
            model: response?.model || 'unknown',
            latency_ms: duration,
            status: 'success'
        };

        await monitoringService.trackPerformance(metric);
        return response;
    } catch (error: any) {
        const duration = Date.now() - startTime;
        
        const metric: PerformanceMetric = {
            tenant_id: tenantId as string,
            provider: 'unknown',
            model: 'unknown',
            latency_ms: duration,
            status: 'error',
            error_message: error.message
        };

        await monitoringService.trackPerformance(metric);
        throw error;
    }
}
