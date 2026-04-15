import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createUsageTelemetryMiddleware } from '../../src/middleware/usageTelemetryMiddleware';

describe('usageTelemetryMiddleware', () => {
    let mockRequest: any;
    let mockRepo: any;
    let middleware: any;

    beforeEach(() => {
        vi.clearAllMocks();
        mockRepo = {
            increment: vi.fn().mockResolvedValue(undefined)
        };
        middleware = createUsageTelemetryMiddleware(mockRepo);
        mockRequest = {
            tenantContext: null
        };
    });

    it('should skip tracking if tenant context is missing', async () => {
        await middleware(mockRequest);
        expect(mockRepo.increment).not.toHaveBeenCalled();
    });

    it('should track usage if tenant context is present', async () => {
        mockRequest.tenantContext = {
            tenant_id: 't-123',
            user_id: 'u-456'
        };

        await middleware(mockRequest);
        
        // Wait for potential async call (.catch block)
        await new Promise(resolve => setTimeout(resolve, 10));
        
        expect(mockRepo.increment).toHaveBeenCalledWith('t-123', 'api_requests_total', 1);
    });
});
