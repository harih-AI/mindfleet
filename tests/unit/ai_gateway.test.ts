import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIGatewayService } from '../../src/services/ai_gateway_service';
import { AIGatewayController } from '../../src/controllers/ai_gateway_controller';
import { FastifyRequest, FastifyReply } from 'fastify';

describe('AIGatewayService', () => {
    const mockEventJournal = {
        logEvent: vi.fn()
    };
    const mockOrchestrator = {
        handleRequest: vi.fn().mockResolvedValue({ status: 'ok', response: 'Test Response' })
    };
    const mockBudgetService = {
        validateBudget: vi.fn().mockResolvedValue(true)
    };
    const mockSafetyService = {
        validatePrompt: vi.fn().mockResolvedValue({ isValid: true })
    };
    const mockResponseSafety = {
        validateResponse: vi.fn().mockResolvedValue({ isValid: true })
    };
    const mockAbuseDetection = {
        checkAbuse: vi.fn().mockResolvedValue({ isAbusive: false })
    };
    const mockRequestLogging = {
        logAIRequest: vi.fn().mockResolvedValue(undefined)
    };
    const mockPerfMonitoring = {
        trackPerformance: vi.fn().mockResolvedValue(undefined)
    };
    let service: AIGatewayService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIGatewayService(
            mockEventJournal as any,
            mockOrchestrator as any,
            mockBudgetService as any,
            mockSafetyService as any,
            mockResponseSafety as any,
            mockAbuseDetection as any,
            mockRequestLogging as any,
            mockPerfMonitoring as any
        );
    });

    it('should successfully normalize and forward a valid AI request', async () => {
        const response = await service.processAIRequest({
            tenant_id: 'tenant-123',
            user_id: 'user-123',
            role: 'owner',
            message: 'Generate a dispatch summary',
            context: { module: 'dispatch' }
        });

        expect(response.status).toBe('ok');
        expect(response.response).toBe('Test Response');
        
        expect(mockOrchestrator.handleRequest).toHaveBeenCalledTimes(1);
        const arg = mockOrchestrator.handleRequest.mock.calls[0][0];
        expect(arg.tenant_id).toBe('tenant-123');
        expect(arg.user_id).toBe('user-123');
        expect(arg.prompt).toBe('Generate a dispatch summary');
        expect(arg.module_context).toBe('dispatch');
        expect(arg.request_id).toBeDefined();

        expect(mockEventJournal.logEvent).toHaveBeenCalledTimes(1);
    });

    it('should throw an error for unauthorized roles', async () => {
        await expect(service.processAIRequest({
            tenant_id: 'tenant-123',
            user_id: 'user-123',
            role: 'STAFF', // STAFF is not an allowed role in AIGatewayService by default
            message: 'Hello'
        })).rejects.toThrow('Unauthorized role');
    });

    it('should throw error if message is missing', async () => {
        await expect(service.processAIRequest({
            tenant_id: 'tenant-123',
            user_id: 'user-123',
            role: 'OWNER',
            message: ''
        })).rejects.toThrow('missing "message"');
    });
});

describe('AIGatewayController', () => {
    const mockAiService = { processAIRequest: vi.fn() };
    const mockIdempotencyOrchestrator = { processWithIdempotency: vi.fn() };
    const controller = new AIGatewayController(mockAiService as any, mockIdempotencyOrchestrator as any);

    const makeMockReply = () => {
        const reply: any = {};
        reply.code = vi.fn().mockReturnValue(reply);
        reply.send = vi.fn().mockReturnValue(reply);
        return reply as FastifyReply;
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should reject request without tenant or user context', async () => {
        const req = { tenantContext: {}, body: {}, headers: {} } as unknown as FastifyRequest;
        const reply = makeMockReply();

        await controller.chat(req, reply);

        expect(reply.code).toHaveBeenCalledWith(400);
        expect(reply.send).toHaveBeenCalledWith({ error: 'Missing tenant context or user identification' });
    });

    it('should forward valid payload to idempotency orchestrator', async () => {
        const req = {
            tenantContext: { tenant_id: 't-1', user_id: 'u-1', role: 'admin' },
            body: { message: 'Hi', idempotency_key: 'key-1' },
            headers: {}
        } as any;
        const reply = makeMockReply();
        mockIdempotencyOrchestrator.processWithIdempotency.mockResolvedValue({ status: 'ok' });

        await controller.chat(req, reply);

        expect(mockIdempotencyOrchestrator.processWithIdempotency).toHaveBeenCalledWith({
            tenant_id: 't-1',
            user_id: 'u-1',
            role: 'admin',
            message: 'Hi',
            context: undefined,
            idempotency_key: 'key-1'
        });
        expect(reply.code).toHaveBeenCalledWith(200);
    });

    it('should handle service throwing authorization error', async () => {
        const req = {
            tenantContext: { tenant_id: 't-1', user_id: 'u-1', role: 'staff' },
            body: { message: 'Hi', idempotency_key: 'key-1' },
            headers: {}
        } as any;
        const reply = makeMockReply();
        mockIdempotencyOrchestrator.processWithIdempotency.mockRejectedValue(new Error('Unauthorized role'));

        await controller.chat(req, reply);

        expect(reply.code).toHaveBeenCalledWith(403);
    });
});
