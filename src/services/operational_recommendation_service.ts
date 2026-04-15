import { AIGatewayService } from './ai_gateway_service';
import { OperationalMetrics } from '../repositories/operational_metrics_repository';

export interface RecommendationResponse {
    recommendation: string;
    metrics: OperationalMetrics;
}

export class OperationalRecommendationService {
    constructor(private aiGateway: AIGatewayService) {}

    /**
     * Generates operational recommendations based on provided metrics.
     */
    async getRecommendations(
        tenantId: string,
        userId: string,
        role: string,
        metrics: OperationalMetrics
    ): Promise<RecommendationResponse> {
        // 1. Generate Prompt
        const prompt = this.buildRecommendationPrompt(metrics);

        // 2. Call AI Gateway
        const aiResponse = await this.aiGateway.processAIRequest({
            tenant_id: tenantId,
            user_id: userId,
            role: role,
            message: prompt,
            context: {
                module: 'operational_recommendation',
                timestamp: metrics.timestamp
            }
        });

        // 3. Return structured recommendation
        return {
            recommendation: aiResponse.response,
            metrics: metrics
        };
    }

    private buildRecommendationPrompt(metrics: OperationalMetrics): string {
        return `Analyze the following operational data and recommend improvements.

Dispatch Runs Today: ${metrics.dispatch_runs_today}
Average Route Distance: ${metrics.average_route_distance} km
Inventory Shortages: ${metrics.inventory_shortages}
Late Deliveries: ${metrics.late_deliveries}
Vehicle Utilization: ${(metrics.vehicle_utilization * 100).toFixed(0)}%

Suggest operational improvements that can increase efficiency. Focus on route optimization, inventory management, or fleet utilization based on these signals.`;
    }
}
