import { PromptRepository } from '../repositories/prompt_repository';
import { AIPrompt } from '../types';

export class PromptRegistryService {
    constructor(private promptRepo: PromptRepository) {}

    /**
     * Retrieves the latest active version of a prompt template.
     */
    async getLatestPrompt(promptName: string, tenantId: string | null = null): Promise<AIPrompt> {
        const prompt = await this.promptRepo.findLatestActive(promptName, tenantId);
        
        if (!prompt) {
            throw new Error(`Prompt template "${promptName}" not found.`);
        }

        return prompt;
    }

    /**
     * Creates a new version of a prompt template.
     * Automatically increments the version number.
     */
    async createNewVersion(params: {
        tenant_id: string | null;
        prompt_name: string;
        prompt_template: string;
        description: string;
    }): Promise<AIPrompt> {
        // 1. Get current max version
        const currentMax = await this.promptRepo.getMaxVersion(params.prompt_name, params.tenant_id);
        const nextVersion = currentMax + 1;

        // 2. Insert new version
        const newPrompt = await this.promptRepo.createVersion({
            tenant_id: params.tenant_id,
            prompt_name: params.prompt_name,
            prompt_template: params.prompt_template,
            prompt_version: nextVersion,
            description: params.description,
            is_active: true
        });

        // 3. Deactivate old versions
        await this.promptRepo.deactivateOlderVersions(params.prompt_name, params.tenant_id, nextVersion);

        return newPrompt;
    }

    /**
     * Lists all versions of a specific prompt template.
     */
    async getPromptHistory(promptName: string, tenantId: string | null = null): Promise<AIPrompt[]> {
        return this.promptRepo.findVersions(promptName, tenantId);
    }
}
