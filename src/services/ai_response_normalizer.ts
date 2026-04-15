import { AIResponseSchema, NormalizedAIResponse } from '../schemas/ai_response_schema';

export class AIResponseNormalizerService {
    /**
     * Normalizes a raw provider response into the consistent internal schema.
     */
    normalize(
        provider: string,
        model: string,
        requestId: string,
        rawPayload: any
    ): NormalizedAIResponse {
        let responseContent = '';
        let promptTokens = 0;
        let completionTokens = 0;

        try {
            switch (provider.toLowerCase()) {
                case 'openai':
                case 'mistral':
                    // Expected format: { choices: [ { message: { content: "..." } } ], usage: { prompt_tokens: 10, completion_tokens: 20 } }
                    responseContent = rawPayload?.choices?.[0]?.message?.content || '';
                    promptTokens = rawPayload?.usage?.prompt_tokens || 0;
                    completionTokens = rawPayload?.usage?.completion_tokens || 0;
                    break;

                case 'anthropic':
                    // Expected format: { content: [ { text: "..." } ], usage: { input_tokens: 10, output_tokens: 20 } }
                    responseContent = rawPayload?.content?.[0]?.text || '';
                    promptTokens = rawPayload?.usage?.input_tokens || 0;
                    completionTokens = rawPayload?.usage?.output_tokens || 0;
                    break;

                case 'internal':
                    // Expected format: { result: "...", tokens: { input: 10, output: 20 } }
                    responseContent = rawPayload?.result || '';
                    promptTokens = rawPayload?.tokens?.input || 0;
                    completionTokens = rawPayload?.tokens?.output || 0;
                    break;

                default:
                    throw new Error(`Unknown provider: ${provider}`);
            }

            const normalizedData = {
                request_id: requestId,
                provider: provider,
                model: model,
                response: responseContent,
                tokens_used: {
                    prompt_tokens: promptTokens,
                    completion_tokens: completionTokens
                },
                timestamp: new Date().toISOString()
            };

            // Schema Validation
            const parsed = AIResponseSchema.safeParse(normalizedData);
            
            if (!parsed.success) {
                throw new Error(`Normalized response validation failed: ${parsed.error.message}`);
            }

            return parsed.data;

        } catch (error: any) {
            throw new Error(`Failed to normalize ${provider} response: ${error.message}`);
        }
    }
}
