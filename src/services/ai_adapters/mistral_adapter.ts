import { AIProviderAdapter, AIProviderOptions, AIRawProviderResponse } from './ai_provider_port';

export class MistralAdapter implements AIProviderAdapter {
    async generateResponse(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse> {
        return {
            provider: 'mistral',
            model: 'mistral-large',
            raw_payload: {
                choices: [
                    { message: { content: `[Mistral general] Generated general response for: ${prompt}` } }
                ],
                usage: {
                    prompt_tokens: prompt.length,
                    completion_tokens: 40
                }
            }
        };
    }
}
