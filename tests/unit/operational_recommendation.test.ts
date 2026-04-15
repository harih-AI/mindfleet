import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OperationalRecommendationService } from '../../src/services/operational_recommendation_service';
import { OperationalMetrics } from '../../src/repositories/operational_metrics_repository';

describe('OperationalRecommendationService', () => {
    const mockAiGateway = {
        processAIRequest: vi.fn()
    };
    
    let service: OperationalRecommendationService;

    const mockMetrics: OperationalMetrics = {
        dispatch_runs_today: 35,
        average_route_distance: 210,
        inventory_shortages: 8,
        late_deliveries: 6,
        vehicle_utilization: 0.72,
        timestamp: new Date().toISOString()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new OperationalRecommendationService(mockAiGateway as any);
    });

    it('should generate a correct prompt and return AI recommendations', async () => {
        mockAiGateway.processAIRequest.mockResolvedValue({
            response: "Recommend increasing route consolidation to improve vehicle utilization."
        });

        const result = await service.getRecommendations('tenant-1', 'user-1', 'ADMIN', mockMetrics);

        // Verify AI Gateway Call
        expect(mockAiGateway.processAIRequest).toHaveBeenCalled();
        const callArgs = mockAiGateway.processAIRequest.mock.calls[0][0];
        expect(callArgs.message).toContain('Vehicle Utilization: 72%');
        expect(callArgs.context.module).toBe('operational_recommendation');

        // Verify Final Response
        expect(result.recommendation).toContain('route consolidation');
        expect(result.metrics.dispatch_runs_today).toBe(35);
    });

    it('should correctly format the recommendation prompt', () => {
        const prompt = (service as any).buildRecommendationPrompt(mockMetrics);
        
        expect(prompt).toContain('Dispatch Runs Today: 35');
        expect(prompt).toContain('Average Route Distance: 210 km');
        expect(prompt).toContain('Vehicle Utilization: 72%');
        expect(prompt).toContain('Suggest operational improvements');
    });
});
