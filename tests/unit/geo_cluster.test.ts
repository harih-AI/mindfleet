import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GeoClusterService } from '../../src/services/geo_cluster_service';
import { Shop } from '../../src/types';

describe('GeoClusterService', () => {
    let service: GeoClusterService;
    const mockShopRepo = {
        findByIds: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
        service = new GeoClusterService(mockShopRepo as any);
    });

    const tenantId = 't-1';
    const runId = 'r-1';

    it('should group shops into H3 clusters', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', geo_lat: 12.91, geo_lng: 80.22 },
            { id: 's-2', name: 'Shop 2', geo_lat: 12.911, geo_lng: 80.221 }, // Nearby s-1
            { id: 's-3', name: 'Shop 3', geo_lat: 13.08, geo_lng: 80.27 }, // Far away
        ];

        mockShopRepo.findByIds.mockResolvedValue(shops);

        const clusters = await service.clusterShops(tenantId, runId, ['s-1', 's-2', 's-3']);

        expect(clusters.length).toBeGreaterThanOrEqual(2);
        const cluster1 = clusters.find(c => c.shops.some(s => s.id === 's-1'));
        expect(cluster1?.shops.some(s => s.id === 's-2')).toBe(true);
        
        const cluster2 = clusters.find(c => c.shops.some(s => s.id === 's-3'));
        expect(cluster2?.shops.some(s => s.id === 's-1')).toBe(false);
    });

    it('should split clusters that exceed MAX_SHOPS_PER_CLUSTER', async () => {
        // Create 25 shops at the same location
        const shops: Partial<Shop>[] = Array.from({ length: 25 }, (_, i) => ({
            id: `s-${i}`,
            name: `Shop ${i}`,
            geo_lat: 12.91,
            geo_lng: 80.22
        }));

        mockShopRepo.findByIds.mockResolvedValue(shops);

        const clusters = await service.clusterShops(tenantId, runId, shops.map(s => s.id!));

        // Expect 2 clusters (20 + 5)
        expect(clusters.length).toBe(2);
        expect(clusters[0].shops.length).toBe(20);
        expect(clusters[1].shops.length).toBe(5);
        expect(clusters[0].cluster_id).toContain('_1');
        expect(clusters[1].cluster_id).toContain('_2');
    });

    it('should skip shops with missing coordinates', async () => {
        const shops: Partial<Shop>[] = [
            { id: 's-1', name: 'Shop 1', geo_lat: 0, geo_lng: 0 },
            { id: 's-2', name: 'Shop 2', geo_lat: 12.91, geo_lng: 80.22 },
        ];

        mockShopRepo.findByIds.mockResolvedValue(shops);

        const clusters = await service.clusterShops(tenantId, runId, ['s-1', 's-2']);

        expect(clusters).toHaveLength(1);
        expect(clusters[0].shops).toHaveLength(1);
        expect(clusters[0].shops[0].id).toBe('s-2');
    });

    it('should throw if no shops provided', async () => {
        await expect(service.clusterShops(tenantId, runId, []))
            .rejects.toThrow('No shops provided');
    });
});
