import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIRequestLoggingService } from '../../src/services/ai_request_logging_service';

describe('AIRequestLoggingService', () => {
    const mockRepo = {
        create: vi.fn().mockResolvedValue({ id: 'log-1' }),
        findByTenant: vi.fn()
    };
    
    let service: AIRequestLoggingService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIRequestLoggingService(mockRepo as any);
    });

    it('should package and persist AI interaction logs', async () => {
        const mockResponse = {
            request_id: 'req-1',
            provider: 'openai',
            model: 'gpt-4o',
            response: 'Success response',
            tokens_used: { prompt_tokens: 100, completion_tokens: 50 },
            timestamp: new Date().toISOString()
        };

        await service.logAIRequest({
            tenant_id: 't1',
            user_id: 'u1',
            request_id: 'req-1',
            prompt: 'Hello AI',
            response: mockResponse,
            latency_ms: 150,
            status: 'success'
        });

        expect(mockRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            request_id: 'req-1',
            prompt: 'Hello AI',
            response: 'Success response',
            prompt_tokens: 100,
            completion_tokens: 50,
            latency_ms: 150
        }));
    });

    it('should handle missing response metadata gracefully', async () => {
        await service.logAIRequest({
            tenant_id: 't1',
            user_id: 'u1',
            request_id: 'req-error',
            prompt: 'Bad request',
            latency_ms: 10,
            status: 'error'
        });

        expect(mockRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            status: 'error',
            prompt_tokens: 0,
            total_tokens: 0
        }));
    });

    it('should fail-safe if repository write fails', async () => {
        mockRepo.create.mockRejectedValue(new Error('DB Down'));
        
        // Should not throw
        await expect(service.logAIRequest({
            tenant_id: 't1',
            user_id: 'u1',
            request_id: 'req-fail',
            prompt: '...',
            latency_ms: 0,
            status: 'error'
        })).resolves.not.toThrow();
    });

    it('should retrieve logs for a tenant', async () => {
        mockRepo.findByTenant.mockResolvedValue([{ id: 'log-1' }]);
        const logs = await service.getTenantLogs('t1');
        expect(logs).toHaveLength(1);
        expect(mockRepo.findByTenant).toHaveBeenCalledWith('t1');
    });
});
