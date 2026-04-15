import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIRetryPolicyService } from '../../src/services/ai_retry_policy_service';
import { EventType } from '../../src/constants/events';

describe('AIRetryPolicyService', () => {
    const mockEventJournal = {
        logEvent: vi.fn().mockResolvedValue({})
    };
    
    let service: AIRetryPolicyService;

    const mockContext = {
        tenant_id: 't-1',
        user_id: 'u-1',
        request_id: 'req-1',
        module: 'test'
    };

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        service = new AIRetryPolicyService(mockEventJournal as any);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should succeed on the first attempt if the operation is fast', async () => {
        const operation = vi.fn().mockResolvedValue('success');
        
        const result = await service.executeWithRetry(operation, mockContext);

        expect(result).toBe('success');
        expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should retry on timeout and eventually succeed', async () => {
        const operation = vi.fn()
            .mockRejectedValueOnce(new Error('ai_request_timeout'))
            .mockResolvedValueOnce('success');

        const resultPromise = service.executeWithRetry(operation, mockContext);
        
        // Advance timers for the delay between retries
        await vi.runAllTimersAsync();
        
        const result = await resultPromise;

        expect(result).toBe('success');
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should retry on rate limit (429) errors', async () => {
        const rateLimitError: any = new Error('Rate limit exceeded');
        rateLimitError.statusCode = 429;

        const operation = vi.fn()
            .mockRejectedValueOnce(rateLimitError)
            .mockResolvedValueOnce('recovered');

        const resultPromise = service.executeWithRetry(operation, mockContext);
        
        await vi.runAllTimersAsync();
        
        const result = await resultPromise;

        expect(result).toBe('recovered');
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should exhaust retries and throw error', async () => {
        const operation = vi.fn().mockRejectedValue(new Error('ai_request_timeout'));

        const resultPromise = service.executeWithRetry(operation, mockContext);
        
        // Wait for all retries (1 initial + 3 retries)
        for (let i = 0; i < 4; i++) {
            await vi.runAllTimersAsync();
        }

        await expect(resultPromise).rejects.toThrow('ai_request_timeout: AI provider did not respond within timeout limit');
        expect(operation).toHaveBeenCalledTimes(4);
    });

    it('should NOT retry on non-retryable errors', async () => {
        const badRequest: any = new Error('Invalid Prompt');
        badRequest.statusCode = 400;

        const operation = vi.fn().mockRejectedValue(badRequest);

        await expect(service.executeWithRetry(operation, mockContext)).rejects.toThrow('Invalid Prompt');
        expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should log a warning if event journal fails but still continue', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockEventJournal.logEvent.mockRejectedValueOnce(new Error('DB Down'));
        
        const operation = vi.fn()
            .mockRejectedValueOnce(new Error('ai_request_timeout'))
            .mockResolvedValueOnce('success');

        const resultPromise = service.executeWithRetry(operation, mockContext);
        await vi.runAllTimersAsync();
        const result = await resultPromise;

        expect(result).toBe('success');
        expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Failed to log AIRequestRetry event'), expect.any(Error));
        consoleSpy.mockRestore();
    });

    it('should validate exponential backoff delays', () => {
        const delay1 = (service as any).calculateDelay(1);
        const delay2 = (service as any).calculateDelay(2);
        const delay3 = (service as any).calculateDelay(3);

        expect(delay1).toBe(500);
        expect(delay2).toBe(1000);
        expect(delay3).toBe(2000);
    });
});
