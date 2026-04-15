import { FastifyRequest, FastifyReply } from 'fastify';
import { AIAbuseDetectionService } from '../services/ai_abuse_detection_service';

/**
 * AI Abuse Prevention Middleware
 * 
 * Guards AI routes against excessive requests and abusive patterns.
 */
export async function aiAbusePreventionMiddleware(
    request: FastifyRequest, 
    reply: FastifyReply, 
    abuseService: AIAbuseDetectionService
) {
    const tenantContext = (request as any).tenantContext;
    const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
    const userId = tenantContext?.user_id || request.headers['x-user-id'];

    if (!tenantId || !userId) {
        return; // Let standard validation handle missing context
    }

    try {
        const result = await abuseService.checkAbuse(tenantId as string, userId as string);
        
        if (result.isAbusive) {
            console.warn(`[AI Abuse Prevention] Blocking request for tenant ${tenantId}: ${result.reason}`);
            return reply.code(429).send({
                error: 'rate_limit_exceeded',
                message: result.reason || 'Too many AI requests. Please try again later.'
            });
        }
    } catch (error) {
        console.error('[AI Abuse Prevention] Error checking for abuse:', error);
        // Fail open to avoid blocking legitimate users if rate check is broken
    }
}
