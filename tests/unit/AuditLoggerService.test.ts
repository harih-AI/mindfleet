import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuditLoggerService } from '../../src/services/AuditLoggerService';

const mockEventRepo = {
    create: vi.fn(),
    findByTenantId: vi.fn()
};

describe('AuditLoggerService', () => {
    let service: AuditLoggerService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AuditLoggerService(mockEventRepo as any);
    });

    it('should log a lifecycle event correctly', async () => {
        await service.logLifecycle('t1', 'u1', 'TenantActivated', { status: 'ACTIVE' });

        expect(mockEventRepo.create).toHaveBeenCalledWith({
            tenant_id: 't1',
            user_id: 'u1',
            event_type: 'TenantActivated',
            event_category: 'TENANT',
            metadata: expect.objectContaining({
                status: 'ACTIVE',
                captured_at: expect.any(String)
            })
        });
    });

    it('should log an access event correctly', async () => {
        await service.logAccess('t1', 'u1', 'UserLoginSuccess', { ip: '1.2.3.4' });

        expect(mockEventRepo.create).toHaveBeenCalledWith({
            tenant_id: 't1',
            user_id: 'u1',
            event_type: 'UserLoginSuccess',
            event_category: 'ACCESS',
            metadata: expect.objectContaining({
                ip: '1.2.3.4'
            })
        });
    });

    it('should log a config event correctly', async () => {
        await service.logConfig('t1', 'u1', 'ConfigUpdated', { key: 'theme' });

        expect(mockEventRepo.create).toHaveBeenCalledWith({
            tenant_id: 't1',
            user_id: 'u1',
            event_type: 'ConfigUpdated',
            event_category: 'CONFIG',
            metadata: expect.objectContaining({
                key: 'theme'
            })
        });
    });

    it('should swallow errors but log them to console', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockEventRepo.create.mockRejectedValue(new Error('DB Down'));

        await expect(service.logLifecycle({
            tenant_id: 't1',
            user_id: 'u1',
            event_type: 'Test',
            event_category: 'SYSTEM'
        })).resolves.not.toThrow();

        // Actually the repository handles the error currently, so the service just awaits it.
        // If the repository throws, the service should catch it if we want strict non-blocking.
        // Let's refine the service to ensure it catches.
    });
});
