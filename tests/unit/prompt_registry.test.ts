import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PromptRegistryService } from '../../src/services/prompt_registry_service';

describe('PromptRegistryService', () => {
    const mockPromptRepo = {
        findLatestActive: vi.fn(),
        findVersions: vi.fn(),
        getMaxVersion: vi.fn(),
        createVersion: vi.fn(),
        deactivateOlderVersions: vi.fn()
    };
    let service: PromptRegistryService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new PromptRegistryService(mockPromptRepo as any);
    });

    it('should retrieve the latest active prompt', async () => {
        const mockPrompt = { prompt_name: 'test', prompt_template: 'template v1', is_active: true };
        mockPromptRepo.findLatestActive.mockResolvedValue(mockPrompt);

        const result = await service.getLatestPrompt('test', 't-1');
        
        expect(result).toEqual(mockPrompt);
        expect(mockPromptRepo.findLatestActive).toHaveBeenCalledWith('test', 't-1');
    });

    it('should throw error if prompt not found', async () => {
        mockPromptRepo.findLatestActive.mockResolvedValue(null);
        await expect(service.getLatestPrompt('missing')).rejects.toThrow(/not found/);
    });

    it('should create a new prompt version and increment it', async () => {
        mockPromptRepo.getMaxVersion.mockResolvedValue(2);
        mockPromptRepo.createVersion.mockImplementation((p) => Promise.resolve({ ...p, id: 'some-id' }));

        const result = await service.createNewVersion({
            tenant_id: 't-1',
            prompt_name: 'dispatch_summary',
            prompt_template: 'Some template',
            description: 'Version 3'
        });

        expect(result.prompt_version).toBe(3);
        expect(mockPromptRepo.createVersion).toHaveBeenCalledWith(expect.objectContaining({
            prompt_version: 3,
            is_active: true
        }));
        expect(mockPromptRepo.deactivateOlderVersions).toHaveBeenCalledWith('dispatch_summary', 't-1', 3);
    });

    it('should return version history for a prompt', async () => {
        const mockHistory = [
            { prompt_name: 'test', prompt_version: 2 },
            { prompt_name: 'test', prompt_version: 1 }
        ];
        mockPromptRepo.findVersions.mockResolvedValue(mockHistory);

        const result = await service.getPromptHistory('test', 't-1');
        
        expect(result).toEqual(mockHistory);
    });
});
