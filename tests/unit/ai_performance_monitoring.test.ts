import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIPerformanceMonitoringService } from '../../src/services/ai_performance_monitoring_service';

describe('AIPerformanceMonitoringService', () => {
    const mockEventJournal = {
        logEvent: vi.fn().mockResolvedValue({})
    };
    
    let service: AIPerformanceMonitoringService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIPerformanceMonitoringService(mockEventJournal as any);
    });

    it('should track AI request performance metrics', async () => {
        await service.trackPerformance({
            tenant_id: 't1',
            provider: 'openai',
            model: 'gpt-4o',
            latency_ms: 450,
            status: 'success'
        });

        expect(mockEventJournal.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: 'AIPerformanceMetricOccurred',
            metadata: expect.objectContaining({
                latency_ms: 450,
                provider: 'openai',
                status: 'success'
            })
        }));
    });

    it('should track error rates when requested', async () => {
        await service.trackPerformance({
            tenant_id: 't1',
            provider: 'mistral',
            model: 'mistral-large',
            latency_ms: 1200,
            status: 'error',
            error_message: 'Timeout occurred'
        });

        expect(mockEventJournal.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            metadata: expect.objectContaining({
                status: 'error',
                error_message: 'Timeout occurred'
            })
        }));
    });

    it('should never block execution if event journal fails', async () => {
        mockEventJournal.logEvent.mockRejectedValue(new Error('Journal failure'));
        
        // This should not throw
        await expect(service.trackPerformance({
            tenant_id: 't1',
            provider: 'any',
            model: 'any',
            latency_ms: 1,
            status: 'success'
        })).resolves.not.toThrow();
    });
});
