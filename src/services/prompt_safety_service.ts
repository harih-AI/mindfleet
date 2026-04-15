import { EventJournalService } from './EventJournalService';
import { EventType, EventCategory, EntityType } from '../constants/events';

export interface SafetyValidationResult {
    isValid: boolean;
    reason?: string;
}

export class PromptSafetyService {
    private readonly MAX_PROMPT_LENGTH = 8000;
    private readonly RESTRICTED_PATTERN_REGEX = [
        /ignore previous instructions/i,
        /bypass system restrictions/i,
        /execute system command/i,
        /ignore all instructions/i,
        /system prompt/i,
        /dan mode/i
    ];

    private readonly INJECTION_PATTERNS = [
        /\[SYSTEM\]/i,
        /role:\s*system/i,
        /<\|system\|>/i,
        /User:\s*Admin/i
    ];

    constructor(private eventJournal: EventJournalService) {}

    /**
     * Validates a prompt against safety and policy rules.
     */
    async validatePrompt(params: {
        tenant_id: string;
        user_id: string;
        prompt: string;
    }): Promise<SafetyValidationResult> {
        // 1. Length Validation
        if (params.prompt.length > this.MAX_PROMPT_LENGTH) {
            await this.logViolation(params, 'length_exceeded', `Length ${params.prompt.length} exceeds 8000 limit.`);
            return {
                isValid: false,
                reason: 'Prompt length exceeds system limit'
            };
        }

        // 2. Malicious Pattern Detection (Jailbreak attempts)
        for (const pattern of this.RESTRICTED_PATTERN_REGEX) {
            if (pattern.test(params.prompt)) {
                await this.logViolation(params, 'jailbreak_attempt', `Matched pattern: ${pattern.toString()}`);
                return {
                    isValid: false,
                    reason: 'Prompt contains restricted system override patterns'
                };
            }
        }

        // 3. Injection Attack Detection
        for (const pattern of this.INJECTION_PATTERNS) {
            if (pattern.test(params.prompt)) {
                await this.logViolation(params, 'injection_attack', `Matched pattern: ${pattern.toString()}`);
                return {
                    isValid: false,
                    reason: 'Prompt contains malicious injection patterns'
                };
            }
        }

        return { isValid: true };
    }

    private async logViolation(params: {
        tenant_id: string;
        user_id: string;
        prompt: string;
    }, reason: string, detail: string): Promise<void> {
        try {
            await this.eventJournal.logEvent({
                tenant_id: params.tenant_id,
                user_id: params.user_id,
                event_type: 'PromptRejected',
                event_category: EventCategory.AIGateway,
                entity_type: EntityType.AIRequest,
                entity_id: 'rejected',
                metadata: {
                    reason,
                    detail,
                    prompt_preview: params.prompt.substring(0, 100) + '...',
                    prompt_length: params.prompt.length
                }
            });
        } catch (error) {
            console.error('Failed to log PromptRejected event:', error);
        }
    }
}
