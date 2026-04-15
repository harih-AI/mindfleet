import * as h3 from 'h3-js';
import { ShopRepository } from '../repositories/ShopRepository';
import { Shop } from '../types';

export interface Cluster {
    cluster_id: string;
    shops: { id: string; name: string; lat: number; lng: number }[];
}

export class GeoClusterService {
    private readonly RESOLUTION = 8;
    private readonly MAX_SHOPS_PER_CLUSTER = 20;

    constructor(private shopRepo: ShopRepository) {}

    async clusterShops(tenantId: string, dispatchRunId: string, eligibleShopIds: string[]): Promise<Cluster[]> {
        if (!eligibleShopIds || eligibleShopIds.length === 0) {
            throw new Error('No shops provided for clustering');
        }

        // 1. Fetch shop geo data
        const shops = await this.shopRepo.findByIds(tenantId, eligibleShopIds);
        
        if (shops.length === 0) {
            throw new Error('No valid shops found for provided IDs');
        }

        // 2. Map coordinates to H3 cells and group
        const h3Groups = new Map<string, Shop[]>();

        for (const shop of shops) {
            if (shop.geo_lat === undefined || shop.geo_lng === undefined || (shop.geo_lat === 0 && shop.geo_lng === 0)) {
                // In a production system, we'd log this or throw
                console.warn(`Shop ${shop.id} missing coordinates, skipping clustering`);
                continue;
            }

            const h3Index = h3.latLngToCell(shop.geo_lat, shop.geo_lng, this.RESOLUTION);
            
            if (!h3Groups.has(h3Index)) {
                h3Groups.set(h3Index, []);
            }
            h3Groups.get(h3Index)!.push(shop);
        }

        const clusters: Cluster[] = [];

        // 3. Balance clusters (Apply shop count limits)
        for (const [h3Index, group] of h3Groups.entries()) {
            if (group.length <= this.MAX_SHOPS_PER_CLUSTER) {
                clusters.push({
                    cluster_id: h3Index,
                    shops: group.map(s => ({ id: s.id, name: s.name, lat: s.geo_lat, lng: s.geo_lng }))
                });
            } else {
                // Split cluster into chunks of MAX_SHOPS_PER_CLUSTER
                let chunkCount = 0;
                for (let i = 0; i < group.length; i += this.MAX_SHOPS_PER_CLUSTER) {
                    const chunk = group.slice(i, i + this.MAX_SHOPS_PER_CLUSTER);
                    clusters.push({
                        cluster_id: `${h3Index}_${++chunkCount}`,
                        shops: chunk.map(s => ({ id: s.id, name: s.name, lat: s.geo_lat, lng: s.geo_lng }))
                    });
                }
            }
        }

        return clusters;
    }
}
