import { AIPromptLogsRepository } from '../repositories/ai_prompt_logs_repository';
import { AIPromptLog } from '../types';

export class AIAuditLoggingService {
    constructor(private auditRepo: AIPromptLogsRepository) {}

    /**
     * Records a full interaction between a user and an AI model.
     */
    async recordInteraction(params: {
        tenant_id: string;
        user_id: string;
        request_id: string;
        model: string;
        provider: string;
        prompt: string;
        response: string;
        metadata?: any;
    }): Promise<void> {
        await this.auditRepo.log({
            tenant_id: params.tenant_id,
            user_id: params.user_id,
            request_id: params.request_id,
            model: params.model,
            provider: params.provider,
            prompt_text: params.prompt,
            response_text: params.response,
            request_metadata: params.metadata || {}
        });
    }

    /**
     * Retrieves audit logs for a specific tenant.
     */
    async getTenantLogs(tenantId: string, limit: number = 50): Promise<AIPromptLog[]> {
        return this.auditRepo.findByTenantId(tenantId, limit);
    }
}
