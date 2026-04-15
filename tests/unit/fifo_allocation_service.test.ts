import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FifoAllocationService } from '../../src/services/fifo_allocation_service';

describe('FifoAllocationService', () => {
    let service: FifoAllocationService;

    const mockAllocationRepo = {
        executeFifoAllocation: vi.fn(),
        findByRunId: vi.fn()
    };

    const mockLineItemRepo = {
        findByRunId: vi.fn()
    };

    const tenantId = 't-1';
    const runId = 'r-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new FifoAllocationService(mockAllocationRepo as any, mockLineItemRepo as any);
    });

    it('should orchestrate allocation for a run with demand', async () => {
        // 1. Mock demand
        const lineItems = [
            { sku_id: 's-1', quantity: 100 },
            { sku_id: 's-2', quantity: 50 }
        ];
        mockLineItemRepo.findByRunId.mockResolvedValue(lineItems);

        // 2. Mock RPC success
        const expectedAllocations = [
            { id: 'a-1', sku_id: 's-1', allocated_quantity: 100 },
            { id: 'a-2', sku_id: 's-2', allocated_quantity: 50 }
        ];
        mockAllocationRepo.executeFifoAllocation.mockResolvedValue(expectedAllocations);

        const result = await service.allocateForRun(tenantId, runId);

        // Assertions
        expect(mockLineItemRepo.findByRunId).toHaveBeenCalledWith(tenantId, runId);
        expect(mockAllocationRepo.executeFifoAllocation).toHaveBeenCalledWith(
            tenantId,
            runId,
            [
                { sku_id: 's-1', quantity: 100 },
                { sku_id: 's-2', quantity: 50 }
            ]
        );
        expect(result).toEqual(expectedAllocations);
    });

    it('should throw error if no line items are found', async () => {
        mockLineItemRepo.findByRunId.mockResolvedValue([]);

        await expect(service.allocateForRun(tenantId, runId))
            .rejects.toThrow(/No line items found/);
    });

    it('should pass through RPC errors verbatim', async () => {
        mockLineItemRepo.findByRunId.mockResolvedValue([{ sku_id: 's-1', quantity: 10 }]);
        mockAllocationRepo.executeFifoAllocation.mockRejectedValue(new Error('Insufficient stock'));

        await expect(service.allocateForRun(tenantId, runId))
            .rejects.toThrow('Insufficient stock');
    });

    it('should retrieve existing allocations for a run', async () => {
        const mockAllocations = [{ id: 'a-1', sku_id: 's-1', allocated_quantity: 10 }];
        mockAllocationRepo.findByRunId.mockResolvedValue(mockAllocations);

        const result = await service.getAllocations(tenantId, runId);
        expect(result).toEqual(mockAllocations);
        expect(mockAllocationRepo.findByRunId).toHaveBeenCalledWith(tenantId, runId);
    });
});
