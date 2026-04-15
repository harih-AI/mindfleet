import { AIProviderAdapter, AIProviderOptions, AIRawProviderResponse } from './ai_adapters/ai_provider_port';
import { OpenAIAdapter } from './ai_adapters/openai_adapter';
import { AnthropicAdapter } from './ai_adapters/anthropic_adapter';
import { MistralAdapter } from './ai_adapters/mistral_adapter';
import { InternalModelAdapter } from './ai_adapters/internal_model_adapter';

export class ModelRouterService {
    private adapters: Map<string, AIProviderAdapter>;

    constructor() {
        // Initialize available providers
        this.adapters = new Map();
        this.adapters.set('openai', new OpenAIAdapter());
        this.adapters.set('anthropic', new AnthropicAdapter());
        this.adapters.set('mistral', new MistralAdapter());
        this.adapters.set('internal', new InternalModelAdapter());
    }

    /**
     * Inspects context and routes to the best model provider
     */
    async routeRequest(prompt: string, options: AIProviderOptions): Promise<AIRawProviderResponse> {
        let selectedProvider = 'mistral'; // default general LLM fallback

        // Routing Rules Engine
        const module = options.module_context?.toLowerCase() || '';

        switch (module) {
            case 'dispatch':
            case 'inventory':
                selectedProvider = 'internal'; // operations focus
                break;
            case 'analytics':
            case 'billing':
            case 'reporting':
                selectedProvider = 'openai'; // heavy reasoning needed
                break;
            case 'support':
            case 'summary':
                selectedProvider = 'anthropic'; // good at summarization
                break;
            case 'general':
            default:
                selectedProvider = 'mistral'; // default chat
                break;
        }

        // Retrieve adapter
        const adapter = this.adapters.get(selectedProvider);

        if (!adapter) {
            console.warn(`[Model Router] Provider '${selectedProvider}' unavailable. Falling back to default.`);
            const fallbackAdapter = this.adapters.get('mistral');
            if (!fallbackAdapter) {
                throw new Error('Critical AI failure: Default provider unavailable.');
            }
            return fallbackAdapter.generateResponse(prompt, options);
        }

        // Call Provider
        try {
            return await adapter.generateResponse(prompt, options);
        } catch (error) {
            console.error(`[Model Router] Provider '${selectedProvider}' failed, attempting fallback.`, error);
            const fallbackAdapter = this.adapters.get('mistral');
            if (!fallbackAdapter) {
         throw new Error('Critical AI failure: Default fallback provider unavailable after primary failure.');
            }
            return fallbackAdapter.generateResponse(prompt, options);
        }
    }
}
