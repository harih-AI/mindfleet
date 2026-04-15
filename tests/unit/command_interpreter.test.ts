import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandInterpreterService } from '../../src/services/command_interpreter_service';

describe('CommandInterpreterService', () => {
    const mockAiGateway = {
        processAIRequest: vi.fn()
    };
    
    let service: CommandInterpreterService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new CommandInterpreterService(mockAiGateway as any);
    });

    it('should correctly interpret a command and return structured JSON', async () => {
        const mockResponse = {
            intent: 'create_dispatch',
            parameters: {
                dispatch_date: '2026-03-16',
                vehicle_count: 5
            }
        };

        mockAiGateway.processAIRequest.mockResolvedValue({
            response: JSON.stringify(mockResponse)
        });

        const result = await service.interpretCommand(
            'tenant-1',
            'user-1',
            'ADMIN',
            'Create a dispatch for tomorrow with 5 vehicles'
        );

        // Verify AI Gateway Call
        expect(mockAiGateway.processAIRequest).toHaveBeenCalled();
        const callArgs = mockAiGateway.processAIRequest.mock.calls[0][0];
        expect(callArgs.message).toContain('Create a dispatch for tomorrow with 5 vehicles');
        expect(callArgs.context.module).toBe('command_interpreter');

        // Verify Final Response
        expect(result.intent).toBe('create_dispatch');
        expect(result.parameters.vehicle_count).toBe(5);
        expect(result.raw_command).toBe('Create a dispatch for tomorrow with 5 vehicles');
    });

    it('should handle markdown-wrapped JSON from AI', async () => {
        const mockResponse = {
            intent: 'view_reports',
            parameters: { period: 'last_week' }
        };

        // Simulating AI returning JSON inside markdown blocks
        const markdownResponse = `Certainly! Here is the structured action:
\`\`\`json
${JSON.stringify(mockResponse)}
\`\`\`
Let me know if you need anything else.`;

        mockAiGateway.processAIRequest.mockResolvedValue({
            response: markdownResponse
        });

        const result = await service.interpretCommand('t1', 'u1', 'ADMIN', 'Show my reports for last week');

        expect(result.intent).toBe('view_reports');
        expect(result.parameters.period).toBe('last_week');
    });

    it('should return interpretation_failed if AI response is not valid JSON', async () => {
        mockAiGateway.processAIRequest.mockResolvedValue({
            response: "I cannot interpret this command because it is too vague."
        });

        const result = await service.interpretCommand('t1', 'u1', 'ADMIN', 'Do something random');

        expect(result.intent).toBe('interpretation_failed');
        expect(result.parameters.original_response).toContain('too vague');
    });

    it('should correctly format the interpretation prompt', () => {
        const prompt = (service as any).buildInterpretationPrompt('Test command');
        
        expect(prompt).toContain('Interpret the following operational command');
        expect(prompt).toContain('Test command');
        expect(prompt).toContain('"intent":');
    });
});
