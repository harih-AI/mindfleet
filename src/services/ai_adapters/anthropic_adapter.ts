import { AIProviderAdapter, AIProviderOptions, AIRawProviderResponse } from './ai_provider_port';

export class AnthropicAdapter implements AIProviderAdapter {
    async generateResponse(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse> {
        return {
            provider: 'anthropic',
            model: 'claude-3',
            raw_payload: {
                content: [
                    { text: `[Anthropic summarization] Generated summary for: ${prompt}` }
                ],
                usage: {
                    input_tokens: prompt.length,
                    output_tokens: 45
                }
            }
        };
    }
}
