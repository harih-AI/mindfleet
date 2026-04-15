import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OperationalAnomalyService, OperationalMetrics } from '../../src/services/operational_anomaly_service';

describe('OperationalAnomalyService', () => {
    const mockAiGateway = {
        processAIRequest: vi.fn()
    };
    
    let service: OperationalAnomalyService;

    const mockMetrics: OperationalMetrics = {
        dispatch_runs_today: 35,
        average_route_distance: 215,
        failed_dispatch_attempts: 6,
        inventory_shortages: 12,
        late_deliveries: 8,
        timestamp: new Date().toISOString()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new OperationalAnomalyService(mockAiGateway as any);
    });

    it('should generate a correct prompt and flag an anomaly if AI highlights risks', async () => {
        // Mock AI response that indicates an anomaly
        mockAiGateway.processAIRequest.mockResolvedValue({
            response: "Warning: The number of failed dispatch attempts (6) is unusual given the daily volume."
        });

        const result = await service.detectAnomalies('tenant-1', 'user-1', 'ADMIN', mockMetrics);

        // Verify AI Gateway Call
        expect(mockAiGateway.processAIRequest).toHaveBeenCalled();
        const callArgs = mockAiGateway.processAIRequest.mock.calls[0][0];
        expect(callArgs.message).toContain('Failed Dispatch Attempts: 6');
        expect(callArgs.context.module).toBe('operational_anomaly_detection');

        // Verify Final Response
        expect(result.anomaly_detected).toBe(true);
        expect(result.insight).toContain('unusual');
    });

    it('should not flag an anomaly for normal healthy signals', async () => {
        // Mock AI response for healthy operations
        mockAiGateway.processAIRequest.mockResolvedValue({
            response: "All metrics appear to be within normal operational parameters for today."
        });

        const result = await service.detectAnomalies('tenant-1', 'user-1', 'ADMIN', mockMetrics);

        expect(result.anomaly_detected).toBe(false);
    });

    it('should correctly format the anomaly prompt', () => {
        const prompt = (service as any).generateAnomalyPrompt(mockMetrics);
        
        expect(prompt).toContain('Dispatch Runs Today: 35');
        expect(prompt).toContain('Failed Dispatch Attempts: 6');
        expect(prompt).toContain('Inventory Shortages: 12');
        expect(prompt).toContain('Late Deliveries: 8');
    });
});
