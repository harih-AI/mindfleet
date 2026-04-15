import { EventJournalService } from './EventJournalService';
import { EventType, EventCategory, EntityType } from '../constants/events';

export class AIRetryPolicyService {
    private readonly MAX_RETRIES = 3;
    private readonly TIMEOUT_MS = 10000; // 10 seconds
    private readonly BASE_DELAY_MS = 500;

    constructor(private eventJournal: EventJournalService) {}

    /**
     * Executes an AI operation with timeout and retry logic.
     */
    async executeWithRetry<T>(
        operation: () => Promise<T>,
        context: { tenant_id: string; user_id: string; request_id: string; module: string }
    ): Promise<T> {
        let lastError: any;

        for (let attempt = 0; attempt <= this.MAX_RETRIES; attempt++) {
            try {
                if (attempt > 0) {
                    const delay = this.calculateDelay(attempt);
                    console.log(`[AI Retry Policy] Retry attempt ${attempt} for request ${context.request_id} after ${delay}ms delay`);
                    
                    // Log retry event
                    await this.eventJournal.logEvent({
                        tenant_id: context.tenant_id,
                        user_id: context.user_id,
                        event_type: EventType.AIRequestRetry,
                        event_category: EventCategory.AIGateway,
                        entity_type: EntityType.AIRequest,
                        entity_id: context.request_id,
                        metadata: {
                            retry_attempt: attempt,
                            module: context.module
                        }
                    }).catch(err => console.error('[AI Retry Policy] Failed to log AIRequestRetry event:', err));

                    await new Promise(resolve => setTimeout(resolve, delay));
                }

                // Execute with timeout
                return await this.withTimeout(operation(), this.TIMEOUT_MS);
            } catch (error: any) {
                lastError = error;
                console.warn(`[AI Retry Policy] Attempt ${attempt} failed for request ${context.request_id}: ${error.message}`);
                
                // If attempt is the last one or error is not retryable, throw
                if (attempt === this.MAX_RETRIES || !this.isRetryable(error)) {
                    break;
                }
            }
        }

        // Exhausted retries or non-retryable error
        if (lastError?.message === 'ai_request_timeout') {
            throw new Error('ai_request_timeout: AI provider did not respond within timeout limit');
        }
        
        throw lastError || new Error('ai_request_failed: Max retries exhausted');
    }

    private calculateDelay(attempt: number): number {
        // delay = base_delay * 2^(retry_attempt - 1)
        // retry 1 -> 500ms
        // retry 2 -> 1000ms
        // retry 3 -> 2000ms
        return this.BASE_DELAY_MS * Math.pow(2, attempt - 1);
    }

    private async withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
        let timer: NodeJS.Timeout;
        const timeoutPromise = new Promise<T>((_, reject) => {
            timer = setTimeout(() => reject(new Error('ai_request_timeout')), timeoutMs);
        });

        try {
            const result = await Promise.race([promise, timeoutPromise]);
            clearTimeout(timer!);
            return result;
        } catch (error) {
            clearTimeout(timer!);
            throw error;
        }
    }

    private isRetryable(error: any): boolean {
        const msg = error.message?.toLowerCase() || '';
        const statusCode = error.statusCode || error.status;

        // Rate limits (429) and Server Errors (5xx) are usually retryable
        if (statusCode === 429 || (statusCode >= 500 && statusCode < 600)) {
            return true;
        }

        // Specific error messages
        return msg.includes('timeout') || 
               msg.includes('etimedout') || 
               msg.includes('econnrefused') || 
               msg.includes('rate limit');
    }
}
