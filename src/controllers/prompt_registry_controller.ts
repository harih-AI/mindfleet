import { FastifyRequest, FastifyReply } from 'fastify';
import { PromptRegistryService } from '../services/prompt_registry_service';

export class PromptRegistryController {
    constructor(private registryService: PromptRegistryService) {}

    async getPrompt(request: FastifyRequest, reply: FastifyReply) {
        const { prompt_name } = request.params as { prompt_name: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        try {
            // Priority: Tenant Prompt -> Fallback to Global (tenant_id = null)
            let prompt;
            try {
                prompt = await this.registryService.getLatestPrompt(prompt_name, tenantId as string);
            } catch (e) {
                // If tenant prompt not found, try global
                prompt = await this.registryService.getLatestPrompt(prompt_name, null);
            }

            return reply.code(200).send({
                success: true,
                data: prompt
            });
        } catch (error: any) {
            return reply.code(404).send({ error: error.message });
        }
    }

    async createPrompt(request: FastifyRequest, reply: FastifyReply) {
        const body = request.body as any;
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'] || null;

        if (!body.prompt_name || !body.prompt_template) {
            return reply.code(400).send({ error: 'Missing prompt_name or prompt_template' });
        }

        try {
            const newPrompt = await this.registryService.createNewVersion({
                tenant_id: tenantId as string,
                prompt_name: body.prompt_name,
                prompt_template: body.prompt_template,
                description: body.description || ''
            });

            return reply.code(201).send({
                success: true,
                data: newPrompt
            });
        } catch (error: any) {
            return reply.code(500).send({ error: 'Failed to create prompt version', message: error.message });
        }
    }

    async getHistory(request: FastifyRequest, reply: FastifyReply) {
        const { prompt_name } = request.params as { prompt_name: string };
        const tenantContext = (request as any).tenantContext;
        const tenantId = tenantContext?.tenant_id || request.headers['x-tenant-id'];

        try {
            const history = await this.registryService.getPromptHistory(prompt_name, tenantId as string);
            return reply.code(200).send({
                success: true,
                data: history
            });
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    }
}
