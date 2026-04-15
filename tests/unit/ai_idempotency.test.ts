import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIIdempotencyOrchestrator } from '../../src/services/ai_idempotency_orchestrator';

describe('AIIdempotencyOrchestrator', () => {
    let orchestrator: AIIdempotencyOrchestrator;
    const mockIdempotencyService = {
        generateRequestHash: vi.fn(),
        checkRequest: vi.fn(),
        recordProcessing: vi.fn(),
        completeRequest: vi.fn(),
        failRequest: vi.fn()
    };
    const mockGatewayService = {
        processAIRequest: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        orchestrator = new AIIdempotencyOrchestrator(
            mockIdempotencyService as any,
            mockGatewayService as any
        );
    });

    const mockParams = {
        tenant_id: 't-123',
        user_id: 'u-123',
        role: 'ADMIN',
        message: 'Hello AI',
        idempotency_key: 'key-1'
    };

    it('should process a new request successfully', async () => {
        mockIdempotencyService.generateRequestHash.mockReturnValue('hash-1');
        mockIdempotencyService.checkRequest.mockResolvedValue(null);
        mockIdempotencyService.recordProcessing.mockResolvedValue({ id: 'log-1' });
        mockGatewayService.processAIRequest.mockResolvedValue({ response: 'Processed' });

        const result = await orchestrator.processWithIdempotency(mockParams);

        expect(result).toEqual({ response: 'Processed' });
        expect(mockIdempotencyService.recordProcessing).toHaveBeenCalled();
        expect(mockIdempotencyService.completeRequest).toHaveBeenCalledWith('log-1', { response: 'Processed' });
    });

    it('should return cached response for completed duplicate request', async () => {
        const cachedResponse = { response: 'Cached' };
        mockIdempotencyService.generateRequestHash.mockReturnValue('hash-1');
        mockIdempotencyService.checkRequest.mockResolvedValue({
            status: 'completed',
            request_hash: 'hash-1',
            response_payload: cachedResponse
        });

        const result = await orchestrator.processWithIdempotency(mockParams);

        expect(result).toEqual(cachedResponse);
        expect(mockGatewayService.processAIRequest).not.toHaveBeenCalled();
    });

    it('should throw conflict error if same key is used for different payload', async () => {
        mockIdempotencyService.generateRequestHash.mockReturnValue('hash-NEW');
        mockIdempotencyService.checkRequest.mockResolvedValue({
            status: 'completed',
            request_hash: 'hash-OLD'
        });

        await expect(orchestrator.processWithIdempotency(mockParams))
            .rejects.toThrow(/Idempotency Key Conflict/);
    });

    it('should throw error if request is already in progress', async () => {
        mockIdempotencyService.generateRequestHash.mockReturnValue('hash-1');
        mockIdempotencyService.checkRequest.mockResolvedValue({
            status: 'processing',
            request_hash: 'hash-1'
        });

        await expect(orchestrator.processWithIdempotency(mockParams))
            .rejects.toThrow(/already in progress/);
    });

    it('should fail request log if gateway failure occurs', async () => {
        mockIdempotencyService.generateRequestHash.mockReturnValue('hash-1');
        mockIdempotencyService.checkRequest.mockResolvedValue(null);
        mockIdempotencyService.recordProcessing.mockResolvedValue({ id: 'log-1' });
        mockGatewayService.processAIRequest.mockRejectedValue(new Error('AI Provider Offline'));

        await expect(orchestrator.processWithIdempotency(mockParams))
            .rejects.toThrow('AI Provider Offline');
        
        expect(mockIdempotencyService.failRequest).toHaveBeenCalledWith('log-1');
    });
});
