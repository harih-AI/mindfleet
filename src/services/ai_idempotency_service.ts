import { AIRequestRepository, AIRequestLog } from '../repositories/ai_request_repository';
import crypto from 'crypto';

export class AIIdempotencyService {
    constructor(private readonly repository: AIRequestRepository) {}

    /**
     * Hashes the request payload to ensure same key is not used for different inputs
     */
    generateRequestHash(payload: any): string {
        return crypto
            .createHash('sha256')
            .update(JSON.stringify(payload || {}))
            .digest('hex');
    }

    /**
     * Checks if a request with this key already exists for the tenant.
     */
    async checkRequest(tenantId: string, idempotencyKey: string): Promise<AIRequestLog | null> {
        return this.repository.findByIdempotencyKey(tenantId, idempotencyKey);
    }

    /**
     * Records the initial state of a new request
     */
    async recordProcessing(
        tenantId: string, 
        userId: string, 
        idempotencyKey: string, 
        requestHash: string
    ): Promise<AIRequestLog> {
        return this.repository.createLog({
            tenant_id: tenantId,
            user_id: userId,
            idempotency_key: idempotencyKey,
            request_hash: requestHash,
            status: 'processing',
            response_payload: null
        });
    }

    /**
     * Marks a request as completed with its response payload
     */
    async completeRequest(requestId: string, payload: any): Promise<void> {
        await this.repository.updateLog(requestId, {
            status: 'completed',
            response_payload: payload
        });
    }

    /**
     * Marks a request as failed
     */
    async failRequest(requestId: string): Promise<void> {
        await this.repository.updateLog(requestId, {
            status: 'failed'
        });
    }
}
