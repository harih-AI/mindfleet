import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIAuditLoggingService } from '../../src/services/ai_audit_logging_service';

describe('AIAuditLoggingService', () => {
    const mockAuditRepo = {
        logEvent: vi.fn(),
        findByTenantId: vi.fn()
    };
    let service: AIAuditLoggingService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIAuditLoggingService(mockAuditRepo as any);
    });

    it('should record an AI interaction', async () => {
        const interaction = {
            tenant_id: 't-1',
            user_id: 'u-1',
            request_id: 'req-1',
            model: 'gpt-4',
            provider: 'openai',
            prompt: 'Hello',
            response: 'Hi there',
            metadata: { module: 'chat' }
        };

        await service.recordInteraction(interaction);

        expect(mockAuditRepo.logEvent).toHaveBeenCalledWith({
            tenant_id: 't-1',
            user_id: 'u-1',
            request_id: 'req-1',
            model: 'gpt-4',
            provider: 'openai',
            prompt_text: 'Hello',
            response_text: 'Hi there',
            request_metadata: { module: 'chat' }
        });
    });

    it('should retrieve tenant logs', async () => {
        const mockLogs = [
            { id: '1', request_id: 'req-1', prompt_text: 'Hello' }
        ];
        mockAuditRepo.findByTenantId.mockResolvedValue(mockLogs);

        const result = await service.getTenantLogs('t-1', 10);
        
        expect(result).toEqual(mockLogs);
        expect(mockAuditRepo.findByTenantId).toHaveBeenCalledWith('t-1', 10);
    });
});
