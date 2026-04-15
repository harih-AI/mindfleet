import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryBatchService } from '../../src/services/inventory_batch_service';

describe('InventoryBatchService', () => {
    let service: InventoryBatchService;

    const mockRepo = {
        create: vi.fn(),
        findFIFOAvailable: vi.fn(),
        updateRemainingQuantity: vi.fn()
    };

    const tenantId = 't-1';
    const warehouseId = 'w-1';
    const skuId = 's-1';

    beforeEach(() => {
        vi.clearAllMocks();
        service = new InventoryBatchService(mockRepo as any);
    });

    describe('createBatch', () => {
        it('should create a batch successfully', async () => {
            const batchData = {
                warehouse_id: warehouseId,
                sku_id: skuId,
                batch_number: 'B1',
                quantity: 100,
                expiry_date: '2026-12-31'
            };

            mockRepo.create.mockResolvedValue({ id: 'b-1', ...batchData, remaining_quantity: 100, status: 'active' });

            const result = await service.createBatch(tenantId, batchData);

            expect(result.id).toBe('b-1');
            expect(mockRepo.create).toHaveBeenCalledWith(expect.objectContaining({ tenant_id: tenantId }));
        });

        it('should throw if quantity is zero or negative', async () => {
             const batchData = {
                warehouse_id: warehouseId,
                sku_id: skuId,
                batch_number: 'B1',
                quantity: 0,
                expiry_date: '2026-12-31'
            };

            await expect(service.createBatch(tenantId, batchData)).rejects.toThrow('Quantity must be greater than zero');
        });
    });

    describe('allocateInventory (FIFO)', () => {
        it('should allocate from a single batch if it has enough stock', async () => {
            const batches = [
                { id: 'b-old', remaining_quantity: 100, expiry_date: '2026-06-01', created_at: '2026-01-01' }
            ];
            mockRepo.findFIFOAvailable.mockResolvedValue(batches);

            const result = await service.allocateInventory(tenantId, warehouseId, skuId, 50);

            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({ batch_id: 'b-old', allocated_quantity: 50 });
            expect(mockRepo.updateRemainingQuantity).toHaveBeenCalledWith('b-old', 50);
        });

        it('should allocate across multiple batches following FIFO (expiry first)', async () => {
            const batches = [
                { id: 'b-expires-soon', remaining_quantity: 30, expiry_date: '2026-05-01', created_at: '2026-02-01' },
                { id: 'b-expires-later', remaining_quantity: 100, expiry_date: '2026-06-01', created_at: '2026-01-01' }
            ];
            mockRepo.findFIFOAvailable.mockResolvedValue(batches);

            const result = await service.allocateInventory(tenantId, warehouseId, skuId, 50);

            expect(result).toHaveLength(2);
            expect(result[0]).toEqual({ batch_id: 'b-expires-soon', allocated_quantity: 30 });
            expect(result[1]).toEqual({ batch_id: 'b-expires-later', allocated_quantity: 20 });
            expect(mockRepo.updateRemainingQuantity).toHaveBeenCalledWith('b-expires-soon', 0);
            expect(mockRepo.updateRemainingQuantity).toHaveBeenCalledWith('b-expires-later', 80);
        });

        it('should throw error if total inventory is insufficient', async () => {
            mockRepo.findFIFOAvailable.mockResolvedValue([
                { id: 'b1', remaining_quantity: 10, expiry_date: '2026-06-01' }
            ]);

            await expect(service.allocateInventory(tenantId, warehouseId, skuId, 50))
                .rejects.toThrow(/Insufficient inventory/);
        });
    });
});
