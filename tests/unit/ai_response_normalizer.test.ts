import { describe, it, expect, beforeEach } from 'vitest';
import { AIResponseNormalizerService } from '../../src/services/ai_response_normalizer';

describe('AIResponseNormalizerService', () => {
    let normalizer: AIResponseNormalizerService;

    beforeEach(() => {
        normalizer = new AIResponseNormalizerService();
    });

    const mockRequestDetails = {
        model: 'gpt-4o',
        request_id: '5f46e68a-9a13-42e8-b229-b80ee530b84d'
    };

    it('should normalize OpenAI responses', () => {
        const rawResponse = {
            choices: [{ message: { content: 'OpenAI Test Response' } }],
            usage: { prompt_tokens: 10, completion_tokens: 20 }
        };

        const result = normalizer.normalize('openai', 'gpt-4o', mockRequestDetails.request_id, rawResponse);

        expect(result.request_id).toBe(mockRequestDetails.request_id);
        expect(result.provider).toBe('openai');
        expect(result.response).toBe('OpenAI Test Response');
        expect(result.tokens_used.prompt_tokens).toBe(10);
        expect(result.tokens_used.completion_tokens).toBe(20);
        expect(result.timestamp).toBeDefined();
    });

    it('should normalize Anthropic responses', () => {
        const rawResponse = {
            content: [{ text: 'Anthropic Test Response' }],
            usage: { input_tokens: 15, output_tokens: 25 }
        };

        const result = normalizer.normalize('anthropic', 'claude-3', mockRequestDetails.request_id, rawResponse);

        expect(result.provider).toBe('anthropic');
        expect(result.response).toBe('Anthropic Test Response');
        expect(result.tokens_used.prompt_tokens).toBe(15);
        expect(result.tokens_used.completion_tokens).toBe(25);
    });

    it('should normalize Internal Model responses', () => {
        const rawResponse = {
            result: 'Internal Ops Response',
            tokens: { input: 12, output: 22 }
        };

        const result = normalizer.normalize('internal', 'internal-ops-ai', mockRequestDetails.request_id, rawResponse);

        expect(result.provider).toBe('internal');
        expect(result.response).toBe('Internal Ops Response');
        expect(result.tokens_used.prompt_tokens).toBe(12);
        expect(result.tokens_used.completion_tokens).toBe(22);
    });

    it('should reject responses with empty content (Schema Validation)', () => {
        const rawResponse = {
            choices: [{ message: { content: '' } }],
            usage: { prompt_tokens: 10, completion_tokens: 20 }
        };

        expect(() => {
            normalizer.normalize('openai', 'gpt-4o', mockRequestDetails.request_id, rawResponse);
        }).toThrow(/Response content cannot be empty/);
    });

    it('should reject explicitly malformed structures that fail parsing', () => {
        const rawResponse = {
            // Missing 'choices' altogether
            usage: { prompt_tokens: 10, completion_tokens: 20 }
        };

        expect(() => {
            normalizer.normalize('openai', 'gpt-4o', mockRequestDetails.request_id, rawResponse);
        }).toThrow(/Response content cannot be empty/);
    });

    it('should throw error for unknown provider', () => {
        const rawResponse = {};

        expect(() => {
            normalizer.normalize('unknown', 'model-x', mockRequestDetails.request_id, rawResponse);
        }).toThrow(/Unknown provider: unknown/);
    });
});
