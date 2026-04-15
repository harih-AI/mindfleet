import { TenantRepository } from '../repositories/TenantRepository';
import { Tenant, TenantSettings } from '../types';

export class TenantService {
    constructor(
        private tenantRepo: TenantRepository
    ) { }

    async getTenant(tenantId: string): Promise<Tenant> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error(`Tenant ${tenantId} not found`);
        return tenant;
    }

    async getTenantSettings(tenantId: string): Promise<TenantSettings> {
        const settings = await this.tenantRepo.getSettings(tenantId);
        if (!settings) throw new Error(`Settings for tenant ${tenantId} not found`);
        return settings;
    }
}
