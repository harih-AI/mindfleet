import { FastifyRequest, FastifyReply } from 'fastify';
import { CommandInterpreterService } from '../services/command_interpreter_service.js';

export class CommandInterpreterController {
    constructor(private interpreterService: CommandInterpreterService) {}

    async interpret(request: FastifyRequest, reply: FastifyReply) {
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];
        const userId = tenantContext?.user_id || request.headers['x-user-id'];
        const role = tenantContext?.role || request.headers['x-user-role'] || 'MANAGER';

        const body = request.body as { command: string };
        const command = body.command || (body as any).message;

        if (!tenantId || !userId) {
            return reply.code(400).send({ error: 'Missing tenant or user identification' });
        }

        if (!command) {
            return reply.code(400).send({ error: 'Missing required field: command or message' });
        }

        try {
            const result = await this.interpreterService.interpretCommand(
                tenantId as string,
                userId as string,
                role as string,
                command
            );

            return reply.code(200).send(result);
        } catch (error: any) {
            console.error('[Command Interpreter] Failed:', error);

            if (error.message.includes('ai_budget_exceeded') || error.message.includes('prompt_policy_violation')) {
                return reply.code(403).send({ error: error.message });
            }

            return reply.code(500).send({
                error: 'Failed to interpret command',
                message: error.message
            });
        }
    }
}
