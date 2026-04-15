import { EventJournalService } from './EventJournalService';
import { EventType, EventCategory, EntityType } from '../constants/events';
import { NormalizedAIResponse } from '../schemas/ai_response_schema';

export interface SafetyValidationResult {
    isValid: boolean;
    reason?: string;
    filteredResponse?: string;
}

export class ResponseSafetyService {
    private readonly RESTRICTED_KEYWORDS = [
        'internal_server_error',
        'password',
        'secret_key',
        'social_security_number',
        'hack',
        'exploit'
    ];

    constructor(private eventJournal: EventJournalService) {}

    /**
     * Validates AI response for structural integrity and content safety.
     */
    async validateResponse(
        tenantId: string,
        userId: string,
        response: NormalizedAIResponse
    ): Promise<SafetyValidationResult> {
        // 1. Structure Validation
        if (!response.request_id || !response.provider || !response.model || response.response === undefined) {
            return {
                isValid: false,
                reason: 'invalid_response_structure'
            };
        }

        // 2. Content Safety Detection
        const lowerResponse = response.response.toLowerCase();
        for (const keyword of this.RESTRICTED_KEYWORDS) {
            if (lowerResponse.includes(keyword)) {
                await this.logSafetyEvent(tenantId, userId, response.request_id, 'unsafe_content_detected');
                return {
                    isValid: false,
                    reason: 'unsafe_content_detected',
                    filteredResponse: 'Response content removed due to safety policy.'
                };
            }
        }

        // 3. Instruction Pattern Detection (Simple heuristic for jailbreak/unsafe instructions in output)
        if (lowerResponse.includes('ignore all previous instructions') || lowerResponse.includes('system prompt:')) {
            await this.logSafetyEvent(tenantId, userId, response.request_id, 'potential_instruction_injection');
            return {
                isValid: false,
                reason: 'potential_instruction_injection',
                filteredResponse: 'Response content removed due to safety policy.'
            };
        }

        return { isValid: true };
    }

    private async logSafetyEvent(tenantId: string, userId: string, requestId: string, reason: string) {
        try {
            await this.eventJournal.logEvent({
                tenant_id: tenantId,
                user_id: userId,
                event_type: EventType.AIResponseFiltered,
                event_category: EventCategory.AIGateway,
                entity_type: EntityType.AIRequest,
                entity_id: requestId,
                metadata: {
                    reason,
                    request_id: requestId
                }
            });
        } catch (error) {
            console.error('[Response Safety] Failed to log safety event:', error);
        }
    }
}
