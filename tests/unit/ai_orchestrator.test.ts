import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIOrchestratorService } from '../../src/services/ai_orchestrator_service';

describe('AIOrchestratorService Integration', () => {
    const mockModelRouter = {
        routeRequest: vi.fn()
    };
    const mockResponseNormalizer = {
        normalize: vi.fn()
    };
    const mockTokenMetering = {
        recordUsage: vi.fn()
    };
    const mockAuditLogging = {
        recordInteraction: vi.fn().mockResolvedValue(undefined)
    };
    const mockConversationRetrieval = {
        getAIThread: vi.fn().mockResolvedValue([])
    };
    const mockContextManager = {
        manageContext: vi.fn().mockImplementation((msgs: any[]) => msgs)
    };
    const mockRetryPolicy = {
        executeWithRetry: vi.fn().mockImplementation((fn: () => any) => fn())
    };

    let service: AIOrchestratorService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIOrchestratorService(
            mockModelRouter as any,
            mockResponseNormalizer as any,
            mockTokenMetering as any,
            mockAuditLogging as any,
            mockConversationRetrieval as any,
            mockContextManager as any,
            mockRetryPolicy as any
        );
    });

    it('should route, normalize, meter, and audit an AI request', async () => {
        const mockRequest: any = {
            tenant_id: 't-1',
            user_id: 'u-1',
            request_id: 'req-1',
            prompt: 'Hello AI',
            module_context: 'chat'
        };

        const mockRoutingResult = {
            provider: 'openai',
            model: 'gpt-4o',
            raw_payload: { choices: [{ message: { content: 'Hi user' } }] }
        };

        const mockNormalizedResponse = {
            request_id: 'req-1',
            provider: 'openai',
            model: 'gpt-4o',
            response: 'Hi user',
            tokens_used: { prompt_tokens: 10, completion_tokens: 5 },
            timestamp: new Date().toISOString()
        };

        mockModelRouter.routeRequest.mockResolvedValue(mockRoutingResult);
        mockResponseNormalizer.normalize.mockReturnValue(mockNormalizedResponse);

        const result = await service.handleRequest(mockRequest);

        expect(result).toEqual(mockNormalizedResponse);
        expect(mockModelRouter.routeRequest).toHaveBeenCalledWith('USER: Hello AI', expect.any(Object));
        expect(mockResponseNormalizer.normalize).toHaveBeenCalledWith('openai', 'gpt-4o', 'req-1', mockRoutingResult.raw_payload);
        expect(mockTokenMetering.recordUsage).toHaveBeenCalledWith('t-1', 'u-1', mockNormalizedResponse);
        expect(mockAuditLogging.recordInteraction).toHaveBeenCalledWith({
            tenant_id: 't-1',
            user_id: 'u-1',
            request_id: 'req-1',
            model: 'gpt-4o',
            provider: 'openai',
            prompt: 'Hello AI',
            response: 'Hi user',
            metadata: {
                module: 'chat',
                tokens_used: mockNormalizedResponse.tokens_used
            }
        });
    });
});
