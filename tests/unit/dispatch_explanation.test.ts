import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DispatchExplanationService, DispatchExplanationRequest } from '../../src/services/dispatch_explanation_service';

describe('DispatchExplanationService', () => {
    const mockDispatchRepo = {
        findById: vi.fn()
    };
    const mockAiGateway = {
        processAIRequest: vi.fn()
    };
    
    let service: DispatchExplanationService;

    const mockRequest: DispatchExplanationRequest = {
        dispatch_run_id: 'run-123',
        shops_planned: 42,
        vehicles_used: 6,
        clusters_created: 5,
        total_distance: 210
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new DispatchExplanationService(mockDispatchRepo as any, mockAiGateway as any);
    });

    it('should generate a correct prompt and return the AI response', async () => {
        // Mock valid dispatch run
        mockDispatchRepo.findById.mockResolvedValue({ id: 'run-123' });
        
        // Mock AI Gateway response
        mockAiGateway.processAIRequest.mockResolvedValue({
            response: 'The dispatch system grouped shops into five clusters...'
        });

        const result = await service.generateExplanation('tenant-1', 'user-1', 'ADMIN', mockRequest);

        // Verify Repository Call
        expect(mockDispatchRepo.findById).toHaveBeenCalledWith('tenant-1', 'run-123');

        // Verify AI Gateway Call
        expect(mockAiGateway.processAIRequest).toHaveBeenCalled();
        const callArgs = mockAiGateway.processAIRequest.mock.calls[0][0];
        expect(callArgs.message).toContain('Dispatch ID: run-123');
        expect(callArgs.message).toContain('Shops Planned: 42');
        expect(callArgs.context.module).toBe('dispatch_explanation');

        // Verify Final Response
        expect(result.dispatch_run_id).toBe('run-123');
        expect(result.explanation).toBe('The dispatch system grouped shops into five clusters...');
    });

    it('should throw an error if the dispatch run ID is invalid', async () => {
        // Mock missing dispatch run
        mockDispatchRepo.findById.mockResolvedValue(null);

        await expect(service.generateExplanation('tenant-1', 'user-1', 'ADMIN', mockRequest))
            .rejects.toThrow('invalid_dispatch_run_id');
        
        expect(mockAiGateway.processAIRequest).not.toHaveBeenCalled();
    });

    it('should correctly format the prompt template', () => {
        // Accessing private method for testing prompt generation correctness
        const prompt = (service as any).buildExplanationPrompt(mockRequest);
        
        expect(prompt).toContain('Dispatch ID: run-123');
        expect(prompt).toContain('Shops Planned: 42');
        expect(prompt).toContain('Vehicles Used: 6');
        expect(prompt).toContain('Clusters Created: 5');
        expect(prompt).toContain('Total Route Distance: 210');
        expect(prompt).toContain('Explain why these decisions were made');
    });
});
