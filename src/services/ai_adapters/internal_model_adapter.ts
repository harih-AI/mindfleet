import { AIProviderAdapter, AIProviderOptions, AIRawProviderResponse } from './ai_provider_port';

export class InternalModelAdapter implements AIProviderAdapter {
    async generateResponse(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse> {
        return {
            provider: 'internal',
            model: 'internal-ops-ai',
            raw_payload: {
                result: `[Internal logistics] Computed optimal logic for: ${prompt}`,
                tokens: {
                    input: prompt.length,
                    output: 60
                }
            }
        };
    }
}
