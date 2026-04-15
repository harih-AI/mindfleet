import { AIThreadMessage } from './conversation_retrieval_service';

export interface ModelContextConfig {
    limit: number;
}

export class ContextWindowService {
    private readonly MODEL_LIMITS: Record<string, number> = {
        'gpt-4o': 128000,
        'gpt-4': 8192,
        'claude-3-opus': 200000,
        'claude-3-sonnet': 200000,
        'mistral-large': 32000,
        'internal-model': 16384,
        'default': 8192
    };

    /**
     * Estimates token count for a piece of text.
     * Rule of thumb: ~4 characters per token for English text.
     */
    estimateTokens(text: string): number {
        if (!text) return 0;
        return Math.ceil(text.length / 4);
    }

    /**
     * Trims conversation history to fit within a model's context window.
     * Priority:
     * 1. System messages (Always preserved)
     * 2. Latest User message (Highest priority)
     * 3. Recent context (preserved until limit reached)
     */
    manageContext(messages: AIThreadMessage[], model: string = 'default'): AIThreadMessage[] {
        const limit = this.MODEL_LIMITS[model] || this.MODEL_LIMITS['default'];
        
        let totalTokens = 0;
        const result: AIThreadMessage[] = [];
        
        // 1. Separate system messages (they are always kept if possible)
        const systemMessages = messages.filter(m => m.role === 'system');
        const nonSystemMessages = messages.filter(m => m.role !== 'system');

        // Add system messages tokens
        for (const msg of systemMessages) {
            totalTokens += this.estimateTokens(msg.content);
        }

        if (totalTokens > limit) {
            // Even system messages exceed the limit - this is a configuration error or edge case
            throw new Error(`System instructions alone exceed model context window of ${limit} tokens.`);
        }

        // 2. We need the latest user message (if any) as it's the core of the request
        const lastUserIndex = nonSystemMessages.map(m => m.role).lastIndexOf('user');
        
        // We will build the context backwards from the most recent message
        const candidates: AIThreadMessage[] = [];
        
        for (let i = nonSystemMessages.length - 1; i >= 0; i--) {
            const msg = nonSystemMessages[i];
            const msgTokens = this.estimateTokens(msg.content);
            
            if (totalTokens + msgTokens <= limit) {
                candidates.unshift(msg);
                totalTokens += msgTokens;
            } else {
                // If it's the latest user message, we might have a problem if it doesn't fit
                // But we processed backwards, so the first few we encounter are the most recent.
                break; 
            }
        }

        // Combine system messages at the top, then the trimmed candidates
        return [...systemMessages, ...candidates];
    }

    getModelLimit(model: string): number {
        return this.MODEL_LIMITS[model] || this.MODEL_LIMITS['default'];
    }
}
