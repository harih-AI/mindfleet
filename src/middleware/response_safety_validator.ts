import { FastifyRequest, FastifyReply } from 'fastify';
import { ResponseSafetyService } from '../services/response_safety_service';

/**
 * AI Response Safety Middleware
 * 
 * Intercepts AI responses to validate their safety and content integrity.
 */
export async function responseSafetyValidator(
    request: FastifyRequest, 
    reply: FastifyReply, 
    response: any, 
    safetyService: ResponseSafetyService
) {
    const tenantContext = (request as any).tenantContext;
    const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
    const userId = tenantContext?.user_id || request.headers['x-user-id'];

    if (!tenantId || !userId) {
        return response; // Fallback if no context
    }

    try {
        const result = await safetyService.validateResponse(tenantId as string, userId as string, response);
        
        if (!result.isValid) {
            console.warn(`[Response Safety] Response filtered for request ${response.request_id}: ${result.reason}`);
            return {
                ...response,
                status: 'filtered',
                response: result.filteredResponse || 'Response content removed due to safety policy.',
                reason: result.reason
            };
        }

        return response; // Safe to send
    } catch (error: any) {
        console.error('[Response Safety] Error validating response:', error);
        return {
            ...response,
            status: 'filtered',
            response: 'Internal safety check failed. Response redacted.',
            reason: 'safety_validation_error'
        };
    }
}
