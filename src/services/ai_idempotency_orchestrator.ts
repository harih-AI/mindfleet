import { AIIdempotencyService } from '../services/ai_idempotency_service';
import { AIGatewayService } from '../services/ai_gateway_service';

export class AIIdempotencyOrchestrator {
    constructor(
        private readonly idempotencyService: AIIdempotencyService,
        private readonly gatewayService: AIGatewayService
    ) {}

    async processWithIdempotency(params: {
        tenant_id: string;
        user_id: string;
        role: string;
        message: string;
        context?: Record<string, any>;
        idempotency_key: string;
        conversation_id?: string;
    }): Promise<any> {
        const { tenant_id, user_id, idempotency_key, message } = params;

        // 1. Generate hash for payload validation
        const currentHash = this.idempotencyService.generateRequestHash(params);

        // 2. Check for existing request
        const existingRequest = await this.idempotencyService.checkRequest(tenant_id, idempotency_key);

        if (existingRequest) {
            // Validate that the request hash matches (same key shouldn't be reused for different prompts)
            if (existingRequest.request_hash !== currentHash) {
                throw new Error('Idempotency Key Conflict: The same key was used with a different request payload.');
            }

            if (existingRequest.status === 'processing') {
                throw new Error('Request already in progress. Please retry later.');
            }

            if (existingRequest.status === 'completed') {
                return existingRequest.response_payload;
            }

            // If failed, we allow reprocessing (or could block re-trying same key)
            if (existingRequest.status === 'failed') {
                 // Fall through to re-process or throw error based on product rules
                 // For now, we'll delete/overwrite the failed log or throw
                 throw new Error('Previous request with this key failed. Please use a new idempotency key.');
            }
        }

        // 3. Record "Processing" state
        const logEntry = await this.idempotencyService.recordProcessing(
            tenant_id, 
            user_id, 
            idempotency_key, 
            currentHash
        );

        try {
            // 4. Forward to AI Gateway for full validation & execution
            const response = await this.gatewayService.processAIRequest(params);

            // 5. Success - store result
            await this.idempotencyService.completeRequest(logEntry.id, response);

            return response;
        } catch (error: any) {
            // 6. Failure - update log
            await this.idempotencyService.failRequest(logEntry.id);
            throw error;
        }
    }
}
