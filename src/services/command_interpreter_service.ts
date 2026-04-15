import { AIGatewayService } from './ai_gateway_service';

export interface CommandInterpretationResponse {
    intent: string;
    parameters: Record<string, any>;
    raw_command: string;
}

export class CommandInterpreterService {
    constructor(private aiGateway: AIGatewayService) {}

    /**
     * Interprets a natural language command into a structured system action.
     */
    async interpretCommand(
        tenantId: string,
        userId: string,
        role: string,
        command: string
    ): Promise<CommandInterpretationResponse> {
        // 1. Generate Interpretation Prompt
        // We ask for a structured JSON response to make parsing easier.
        const prompt = this.buildInterpretationPrompt(command);

        // 2. Call AI Gateway
        const aiResponse = await this.aiGateway.processAIRequest({
            tenant_id: tenantId,
            user_id: userId,
            role: role,
            message: prompt,
            context: {
                module: 'command_interpreter',
            }
        });

        // 3. Extract JSON from AI Response
        const structuredAction = this.parseAIResponse(aiResponse.response);

        return {
            intent: structuredAction.intent || 'unknown_action',
            parameters: structuredAction.parameters || {},
            raw_command: command
        };
    }

    private buildInterpretationPrompt(command: string): string {
        return `Interpret the following operational command for a fleet management system and return a structured JSON object.

Command: "${command}"

The JSON object must follow this format:
{
  "intent": "<action_identifier, e.g., create_dispatch, view_reports, check_inventory>",
  "parameters": {
    "<param_name>": "<param_value>"
  }
}

If you are unsure of the action, use "unknown_action". Extract all relevant dates, quantities, and entities.`;
    }

    private parseAIResponse(response: string): any {
        try {
            // Find JSON block if AI wrapped it in markdown
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            const jsonString = jsonMatch ? jsonMatch[0] : response;
            return JSON.parse(jsonString);
        } catch (error) {
            console.error('[Command Interpreter] Failed to parse AI JSON response:', response);
            return {
                intent: 'interpretation_failed',
                parameters: {
                    original_response: response
                }
            };
        }
    }
}
