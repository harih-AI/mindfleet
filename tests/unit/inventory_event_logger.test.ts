import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryEventLogger } from '../../src/services/inventory_event_logger';

describe('InventoryEventLogger', () => {
    let logger: InventoryEventLogger;
    const mockEventRepo = {
        logEvent: vi.fn(),
        findByTenantId: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        logger = new InventoryEventLogger(mockEventRepo as any);
    });

    it('should log InventoryAllocated event correctly', async () => {
        const details = {
            dispatch_run_id: 'run-1',
            sku_id: 'sku-1',
            batch_id: 'batch-1',
            allocated_quantity: 50
        };

        await logger.logAllocation('tenant-1', 'user-1', details);

        expect(mockEventRepo.logEvent).toHaveBeenCalledWith({
            tenant_id: 'tenant-1',
            user_id: 'user-1',
            event_type: 'InventoryAllocated',
            event_category: 'INVENTORY',
            metadata: details
        });
    });

    it('should log InventoryAdjusted event correctly', async () => {
        const details = {
            sku_id: 'sku-1',
            batch_id: 'batch-1',
            adjustment_quantity: -10,
            reason: 'inventory_reconciliation'
        };

        await logger.logAdjustment('tenant-1', 'user-1', details);

        expect(mockEventRepo.logEvent).toHaveBeenCalledWith({
            tenant_id: 'tenant-1',
            user_id: 'user-1',
            event_type: 'InventoryAdjusted',
            event_category: 'INVENTORY',
            metadata: details
        });
    });

    it('should not throw error if event creation fails', async () => {
        mockEventRepo.logEvent.mockRejectedValue(new Error('DB Error'));
        
        // Should not throw
        await expect(logger.logAllocation('tenant-1', 'user-1', {} as any)).resolves.not.toThrow();
    });

    it('should log error message if tenant_id is missing', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        await logger.logAllocation('', 'user-1', {} as any);
        expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Missing tenant_id'));
        consoleSpy.mockRestore();
    });
});
