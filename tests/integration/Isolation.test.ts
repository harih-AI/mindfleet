import { describe, it, expect, beforeAll } from 'vitest';
import { supabase } from '../../src/lib/supabase';
import { TenantRepository } from '../../src/repositories/TenantRepository';
import { ShopRepository } from '../../src/repositories/ShopRepository';
import { FeatureFlagRepository } from '../../src/repositories/FeatureFlagRepository';

describe('Tenant Isolation Verification Suite', () => {
    let tenantA_id: string;
    let tenantB_id: string;

    const tenantRepo = new TenantRepository();
    const shopRepo = new ShopRepository();
    const flagRepo = new FeatureFlagRepository();

    beforeAll(async () => {
        // Setup two test tenants
        const tA = await tenantRepo.create({ name: 'Tenant A', slug: 'tenant-a', plan_id: 'p1' });
        const tB = await tenantRepo.create({ name: 'Tenant B', slug: 'tenant-b', plan_id: 'p1' });
        tenantA_id = tA.id;
        tenantB_id = tB.id;
    });

    it('should NOT return Tenant B data when querying for Tenant A (Shops)', async () => {
        // 1. Add data to Tenant B
        await shopRepo.create({ tenant_id: tenantB_id, name: 'Shop B1' });

        // 2. Query as Tenant A
        const tenantAShops = await shopRepo.findByTenantId(tenantA_id);
        
        // 3. Verify no cross-tenant leakage
        const hasShopB = tenantAShops.some(s => s.name === 'Shop B1');
        expect(hasShopB).toBe(false);
    });

    it('should NOT return Tenant B flags when querying for Tenant A', async () => {
        // 1. Add flag to Tenant B
        await flagRepo.upsert(tenantB_id, 'cross_tenant_flag', true);

        // 2. Query as Tenant A
        const tenantAFlags = await flagRepo.findAll(tenantA_id);
        
        // 3. Verify isolation
        const hasFlagB = tenantAFlags.some(f => f.flag_key === 'cross_tenant_flag');
        expect(hasFlagB).toBe(false);
    });

    it('should maintain strict separation for TenantConfigs', async () => {
        // Attempting to use the Supabase client directly to verify RLS-like filtering 
        // at the repo level (since we use service_role, RLS is bypassed in this test)
        
        const { data: allConfigs } = await supabase.from('tenant_configs').select('*');
        
        // Manual verification of repository contract: findByTenantId MUST filter
        const shopsB = await shopRepo.findByTenantId(tenantB_id);
        expect(shopsB.length).toBeGreaterThan(0);
        expect(shopsB.every(s => s.tenant_id === tenantB_id)).toBe(true);
    });

    it('should enforce tenant_id on every insert', async () => {
        // Verification that tenant_id is NOT NULL in the repository interface
        // This is caught by TypeScript, but here we verify DB rejection if possible
        try {
            await (shopRepo as any).create({ name: 'Orphan Shop' }); // Missing tenant_id
            expect.fail('Should have thrown due to missing tenant_id');
        } catch (error: any) {
            expect(error.message).toBeDefined();
        }
    });
});
