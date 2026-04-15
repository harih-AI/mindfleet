import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { ShopRepository } from '../repositories/ShopRepository';
import { SkuRepository } from '../repositories/SkuRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { EventJournalService } from './EventJournalService';
import { TenantRepository } from '../repositories/TenantRepository';
import { EventCategory, EntityType } from '../constants/events';

export interface BootstrapResult {
    tenant_settings: any;
    shop_registry_initialized: boolean;
    sku_catalog_initialized: boolean;
    staff_structure_initialized: boolean;
}

export class TenantBootstrapService {
    constructor(
        private settingsRepo: TenantSettingsRepository,
        private shopRepo: ShopRepository,
        private skuRepo: SkuRepository,
        private staffRepo: StaffRepository,
        private eventJournal: EventJournalService,
        private tenantRepo: TenantRepository
    ) { }

    async bootstrap(tenantId: string, adminUserId: string): Promise<BootstrapResult> {
        // Validation logic
        let settings = await this.settingsRepo.findByTenantId(tenantId);
        if (!settings) {
            settings = await this.settingsRepo.create({
                tenant_id: tenantId,
                settings: {
                    timezone: 'UTC',
                    currency: 'USD',
                    dispatch_enabled: false,
                    max_vehicles: 50,
                    max_staff: 100,
                    bootstrap_complete: false
                }
            });
        }

        if (settings.settings?.bootstrap_complete) return this.getConfiguration(tenantId);

        // Registry initialization
        const shops = await this.shopRepo.findByTenantId(tenantId);
        if (shops.length === 0) {
            await this.shopRepo.create({
                tenant_id: tenantId,
                name: 'Default Registry Placeholder',
                registry_initialized: true
            });
        }

        const skus = await this.skuRepo.findByTenantId(tenantId);
        if (skus.length === 0) {
            await this.skuRepo.create({
                tenant_id: tenantId,
                name: 'Default SKU Placeholder',
                uom: 'PCS',
                sku_code: 'BOOTSTRAP-001'
            });
        }

        const staffList = await this.staffRepo.findByTenantId(tenantId);
        if (staffList.length === 0) {
            await this.staffRepo.create({
                tenant_id: tenantId,
                user_id: adminUserId,
                staff_code: 'ADMIN-001',
                full_name: 'Administrator',
                status: 'ACTIVE'
            });
        }

        const updatedSettings = await this.settingsRepo.update(tenantId, {
            settings: { ...settings.settings, bootstrap_complete: true }
        });

        // Audit Trail via authoritative event_journal
        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: adminUserId,
            event_type: 'TenantBootstrapCompleted',
            event_category: EventCategory.System,
            entity_type: EntityType.Tenant,
            entity_id: tenantId,
            metadata: {
                settings_initialized: true,
                shops_initialized: true,
                sku_initialized: true,
                staff_initialized: true
            }
        });

        return {
            tenant_settings: updatedSettings,
            shop_registry_initialized: true,
            sku_catalog_initialized: true,
            staff_structure_initialized: true
        };
    }

    async getConfiguration(tenantId: string): Promise<BootstrapResult> {
        const settings = await this.settingsRepo.findByTenantId(tenantId);
        const shops = await this.shopRepo.findByTenantId(tenantId);
        const sku = await this.skuRepo.findByTenantId(tenantId);
        const staff = await this.staffRepo.findByTenantId(tenantId);

        return {
            tenant_settings: settings,
            shop_registry_initialized: shops.length > 0 && shops.some(s => s.registry_initialized),
            sku_catalog_initialized: sku.length > 0,
            staff_structure_initialized: staff.length > 0
        };
    }
}
