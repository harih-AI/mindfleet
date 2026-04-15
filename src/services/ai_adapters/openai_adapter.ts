import { AIProviderAdapter, AIProviderOptions, AIRawProviderResponse } from './ai_provider_port';

export class OpenAIAdapter implements AIProviderAdapter {
    async generateResponse(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse> {
        return {
            provider: 'openai',
            model: 'gpt-4o',
            raw_payload: {
                choices: [
                    { message: { content: `[OpenAI reasoning] Generated analytical response for: ${prompt}` } }
                ],
                usage: {
                    prompt_tokens: prompt.length,
                    completion_tokens: 50
                }
            }
        };
    }
}
