import { describe, it, expect, beforeEach } from 'vitest';
import { ContextWindowService } from '../../src/services/context_window_service';
import { AIThreadMessage } from '../../src/services/conversation_retrieval_service';

describe('ContextWindowService', () => {
    let service: ContextWindowService;

    beforeEach(() => {
        service = new ContextWindowService();
    });

    it('should estimate tokens correctly (approx 4 chars per token)', () => {
        expect(service.estimateTokens('12345678')).toBe(2);
        expect(service.estimateTokens('')).toBe(0);
    });

    it('should preserve system instructions while trimming other messages', () => {
        const messages: AIThreadMessage[] = [
            { role: 'system', content: 'You are a helpful assistant' },
            { role: 'user', content: 'Old message 1' },
            { role: 'assistant', content: 'Old response 1' },
            { role: 'user', content: 'Latest request' }
        ];

        // Set an extremely small limit to force trimming
        // 'You are a helpful assistant' is 27 chars -> ~7 tokens
        // 'Latest request' is 14 chars -> ~4 tokens
        // Total should be around 11 tokens.
        // We'll set limit to 15.
        
        // Overriding the limit in a private map is hard in TS without cast, 
        // but we can use 'default' or a known small model if we had one.
        // Since limits are high, I'll use a very long string to hit the limit.
        
        const longMessage = 'a'.repeat(40000); // ~10,000 tokens
        const smallLimitMessages: AIThreadMessage[] = [
            { role: 'system', content: 'Preserve me' },
            { role: 'user', content: longMessage }, // This should be trimmed first
            { role: 'user', content: 'Keep me' }
        ];

        // Total for 'Preserve me' = 11/4 = 3
        // Total for 'Keep me' = 7/4 = 2
        // Total = 5
        // 'default' limit is 8192. 
        // 10,000 > 8192.
        
        const result = service.manageContext(smallLimitMessages, 'default');
        
        expect(result).toHaveLength(2);
        expect(result[0].content).toBe('Preserve me');
        expect(result[1].content).toBe('Keep me');
    });

    it('should maintain chronological order of preserved messages', () => {
        const messages: AIThreadMessage[] = [
            { role: 'system', content: 'System' },
            { role: 'user', content: 'Msg 1' },
            { role: 'assistant', content: 'Response 1' },
            { role: 'user', content: 'Msg 2' }
        ];

        const result = service.manageContext(messages, 'default');
        expect(result).toEqual(messages);
    });

    it('should throw error if system message alone exceeds limit', () => {
        const systemMessages: AIThreadMessage[] = [
            { role: 'system', content: 's'.repeat(40000) } // ~10k tokens
        ];

        expect(() => service.manageContext(systemMessages, 'default')).toThrow('System instructions alone exceed');
    });
});
