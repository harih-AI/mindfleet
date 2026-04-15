import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ModelRouterService } from '../../src/services/model_router_service';
import { AIProviderOptions } from '../../src/services/ai_adapters/ai_provider_port';

describe('ModelRouterService', () => {
    let router: ModelRouterService;

    beforeEach(() => {
        router = new ModelRouterService();
    });

    const mockOptions: AIProviderOptions = {
        tenant_id: 't-123',
        user_id: 'u-123',
        request_id: 'req-123',
        module_context: 'general'
    };

    it('should route "dispatch" context to internal provider', async () => {
        const options = { ...mockOptions, module_context: 'dispatch' };
        const result = await router.routeRequest('Test prompt', options);
        expect(result.provider).toBe('internal');
        expect(result.model).toBe('internal-ops-ai');
    });

    it('should route "analytics" context to openai provider', async () => {
        const options = { ...mockOptions, module_context: 'analytics' };
        const result = await router.routeRequest('Test prompt', options);
        expect(result.provider).toBe('openai');
        expect(result.model).toBe('gpt-4o');
    });

    it('should route "support" context to anthropic provider', async () => {
        const options = { ...mockOptions, module_context: 'support' };
        const result = await router.routeRequest('Test prompt', options);
        expect(result.provider).toBe('anthropic');
        expect(result.model).toBe('claude-3');
    });

    it('should default to mistral provider for unknown context', async () => {
        const options = { ...mockOptions, module_context: 'unknown_module' };
        const result = await router.routeRequest('Test prompt', options);
        expect(result.provider).toBe('mistral');
        expect(result.model).toBe('mistral-large');
    });

    it('should fallback to default if primary provider throws an error', async () => {
        // Manually break the internal adapter
        const internalAdapter = (router as any).adapters.get('internal');
        vi.spyOn(internalAdapter, 'generateResponse').mockRejectedValue(new Error('Internal model down'));

        const options = { ...mockOptions, module_context: 'dispatch' };
        // The router should catch the error and fallback to mistral
        const result = await router.routeRequest('Test prompt', options);

        expect(internalAdapter.generateResponse).toHaveBeenCalled(); // Tried primary
        expect(result.provider).toBe('mistral'); // Succeeded with fallback
    });
});
