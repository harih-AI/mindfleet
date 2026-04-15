import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TokenMeteringService } from '../../src/services/token_metering_service';
import { NormalizedAIResponse } from '../../src/schemas/ai_response_schema';

describe('TokenMeteringService', () => {
    const mockRepo = {
        recordUsage: vi.fn().mockResolvedValue({}),
        getTenantUsageStats: vi.fn()
    };
    
    const mockCostService = {
        calculateCost: vi.fn().mockReturnValue({ request_cost: 0.05, provider_cost: 0.05 })
    };
    
    let service: TokenMeteringService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TokenMeteringService(mockRepo as any, mockCostService as any);
    });

    it('should calculate and record costs alongside token usage', async () => {
        const mockResponse: NormalizedAIResponse = {
            request_id: 'req-1',
            provider: 'openai',
            model: 'gpt-4',
            response: 'Hello',
            tokens_used: { prompt_tokens: 1000, completion_tokens: 500 },
            timestamp: new Date().toISOString()
        };

        await service.recordUsage('tenant-1', 'user-1', mockResponse);

        expect(mockCostService.calculateCost).toHaveBeenCalledWith('openai', 1000, 500);
        expect(mockRepo.recordUsage).toHaveBeenCalledWith(expect.objectContaining({
            tenant_id: 'tenant-1',
            request_cost: 0.05
        }));
    });

    it('should default tokens to 0 if missing from response', async () => {
        const mockResponse: NormalizedAIResponse = {
            request_id: 'req-2',
            provider: 'openai',
            model: 'gpt-4',
            response: 'Empty tokens',
            timestamp: new Date().toISOString(),
            tokens_used: undefined as any
        };

        await service.recordUsage('t1', 'u1', mockResponse);

        expect(mockCostService.calculateCost).toHaveBeenCalledWith('openai', 0, 0);
        expect(mockRepo.recordUsage).toHaveBeenCalled();
    });

    it('should fail if tenant or user is missing', async () => {
        const mockResponse: any = { request_id: 'req-3' };
        
        await expect(service.recordUsage('', 'u1', mockResponse)).rejects.toThrow('Missing tenant or user context');
    });

    it('should retrieve tenant usage stats correctly', async () => {
        mockRepo.getTenantUsageStats.mockResolvedValue({ 
            total_tokens: 100, 
            requests: 1, 
            total_cost: 0.01 
        });

        const result = await service.getTenantUsage('t1');
        expect(result.total_tokens).toBe(100);
        expect(result.requests).toBe(1);
    });

    it('should fail retrieval if tenant context is missing', async () => {
        await expect(service.getTenantUsage('')).rejects.toThrow('Missing tenant context');
    });
});
