import { DispatchRunRepository } from '../repositories/dispatch_run_repository';
import { AIGatewayService } from './ai_gateway_service';

export interface DispatchExplanationRequest {
    dispatch_run_id: string;
    shops_planned: number;
    vehicles_used: number;
    clusters_created: number;
    total_distance: number;
}

export interface DispatchExplanationResponse {
    dispatch_run_id: string;
    explanation: string;
}

export class DispatchExplanationService {
    constructor(
        private dispatchRepo: DispatchRunRepository,
        private aiGateway: AIGatewayService
    ) {}

    /**
     * Generates a natural language explanation for a dispatch run's outcomes.
     */
    async generateExplanation(
        tenantId: string,
        userId: string,
        role: string,
        data: DispatchExplanationRequest
    ): Promise<DispatchExplanationResponse> {
        // 1. Validate Dispatch Run Existence
        const dispatchRun = await this.dispatchRepo.findById(tenantId, data.dispatch_run_id);
        if (!dispatchRun) {
            throw new Error('invalid_dispatch_run_id: The specified dispatch run was not found.');
        }

        // 2. Generate Prompt
        const prompt = this.buildExplanationPrompt(data);

        // 3. Call AI Gateway
        const aiResponse = await this.aiGateway.processAIRequest({
            tenant_id: tenantId,
            user_id: userId,
            role: role,
            message: prompt,
            context: {
                module: 'dispatch_explanation',
                dispatch_run_id: data.dispatch_run_id
            }
        });

        // 4. Return Structured Payload
        return {
            dispatch_run_id: data.dispatch_run_id,
            explanation: aiResponse.response
        };
    }

    private buildExplanationPrompt(data: DispatchExplanationRequest): string {
        return `Explain the following dispatch outcome in simple terms:

Dispatch ID: ${data.dispatch_run_id}
Shops Planned: ${data.shops_planned}
Vehicles Used: ${data.vehicles_used}
Clusters Created: ${data.clusters_created}
Total Route Distance: ${data.total_distance}

Explain why these decisions were made and summarize the operational outcome.`;
    }
}
