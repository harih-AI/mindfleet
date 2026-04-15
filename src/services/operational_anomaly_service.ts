import { AIGatewayService } from './ai_gateway_service';

export interface OperationalMetrics {
    dispatch_runs_today: number;
    average_route_distance: number;
    failed_dispatch_attempts: number;
    inventory_shortages: number;
    late_deliveries: number;
    timestamp: string;
}

export interface AnomalyInsightResponse {
    anomaly_detected: boolean;
    insight: string;
}

export class OperationalAnomalyService {
    constructor(
        private aiGateway: AIGatewayService
    ) {}

    /**
     * Analyzes operational metrics using AI to detect anomalies.
     */
    async detectAnomalies(
        tenantId: string,
        userId: string,
        role: string,
        metrics: OperationalMetrics
    ): Promise<AnomalyInsightResponse> {
        // 1. Generate Anomaly Detection Prompt
        const prompt = this.generateAnomalyPrompt(metrics);

        // 2. Call AI Gateway
        const aiResponse = await this.aiGateway.processAIRequest({
            tenant_id: tenantId,
            user_id: userId,
            role: role,
            message: prompt,
            context: {
                module: 'operational_anomaly_detection',
                timestamp: metrics.timestamp
            }
        });

        // 3. Interpret AI Response for Anomaly Detection
        // Note: In a production scenario, we might ask the AI to return a structured JSON boolean,
        // but for this implementation, we will perform a simple textual check or return the AI's natural language interpretation.
        const insight = aiResponse.response;
        const isAnomaly = this.interpretAnomalyScore(insight);

        return {
            anomaly_detected: isAnomaly,
            insight: insight
        };
    }

    private generateAnomalyPrompt(metrics: OperationalMetrics): string {
        return `Analyze the following operational metrics and identify potential anomalies.

Dispatch Runs Today: ${metrics.dispatch_runs_today}
Average Route Distance: ${metrics.average_route_distance} km
Failed Dispatch Attempts: ${metrics.failed_dispatch_attempts}
Inventory Shortages: ${metrics.inventory_shortages}
Late Deliveries: ${metrics.late_deliveries}

Identify unusual patterns and provide operational insights. Does any metric seem significantly higher or lower than normal? Summarize the risks.`;
    }

    private interpretAnomalyScore(aiInsight: string): boolean {
        // Simple heuristic: if AI mentions "unusual", "anomaly", "high risk", or "critical", flag it.
        const highRiskKeywords = ['unusual', 'anomaly', 'high risk', 'critical', 'danger', 'abnormal', 'significantly higher'];
        return highRiskKeywords.some(keyword => aiInsight.toLowerCase().includes(keyword));
    }
}
