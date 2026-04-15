import { TenantRepository } from '../repositories/TenantRepository';
import { EventJournalService } from './EventJournalService';
import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { UsageCounterRepository } from '../repositories/UsageCounterRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { ShopRepository } from '../repositories/ShopRepository';
import { SkuRepository } from '../repositories/SkuRepository';
import { Tenant, OnboardingStateResponse, BusinessProfile } from '../types';
import { EventCategory } from '../constants/events';

export class OnboardingService {
    constructor(
        private tenantRepo: TenantRepository,
        private eventJournal: EventJournalService,
        private settingsRepo: TenantSettingsRepository,
        private usageRepo: UsageCounterRepository,
        private staffRepo: StaffRepository,
        private shopRepo: ShopRepository,
        private skuRepo: SkuRepository
    ) { }

    async transitionToRegistered(tenantId: string, actorUserId: string): Promise<void> {
        await this.tenantRepo.updateStatus(tenantId, 'REGISTERED');

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantOnboardingTransition',
            event_category: EventCategory.Tenant,
            entity_type: 'tenant',
            entity_id: tenantId,
            metadata: {
                from: 'PENDING',
                to: 'REGISTERED',
                reason: 'Signup completion'
            }
        });
    }

    async transitionToReady(tenantId: string, actorUserId: string): Promise<void> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');

        await this.tenantRepo.updateStatus(tenantId, 'READY');

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantOnboardingTransition',
            event_category: EventCategory.Tenant,
            entity_type: 'tenant',
            entity_id: tenantId,
            metadata: {
                from: tenant.status,
                to: 'READY',
                reason: 'Initialization complete'
            }
        });
    }

    async activateTenant(tenantId: string, actorUserId: string): Promise<void> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');

        if (tenant.status !== 'READY' && tenant.status !== 'REGISTERED') {
            throw new Error(`Tenant must be in READY or REGISTERED state to activate. Current: ${tenant.status}`);
        }

        await this.tenantRepo.updateStatus(tenantId, 'ACTIVE');

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'TenantActivated',
            event_category: EventCategory.Tenant,
            entity_type: 'tenant',
            entity_id: tenantId,
            metadata: {
                from: tenant.status,
                to: 'ACTIVE',
                reason: 'Admin activation'
            }
        });
    }

    async getOnboardingStatus(tenantId: string): Promise<{ status: Tenant['status'] }> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');
        return { status: tenant.status };
    }

    async getOnboardingState(tenantId: string): Promise<OnboardingStateResponse> {
        const tenant = await this.tenantRepo.findById(tenantId);
        if (!tenant) throw new Error('Tenant not found');
        const settings = await this.settingsRepo.findByTenantId(tenantId);
        const usage = await this.usageRepo.findByTenantId(tenantId);
        const staffList = await this.staffRepo.findByTenantId(tenantId);

        let currentStep: number = 1;
        const s = settings?.settings || {};
        
        if (tenant.status === 'READY' || tenant.status === 'ACTIVE') {
            currentStep = 6;
        } else if (s.simulation) {
            currentStep = 6;
        } else if (s.resources) {
            currentStep = 5;
        } else if (s.inventory) {
            currentStep = 4;
        } else if (s.network) {
            currentStep = 3;
        } else if (s.warehouse_location) {
            currentStep = 2;
        }

        const isCompleted = tenant.status === 'READY' || tenant.status === 'ACTIVE';

        return {
            step: currentStep,
            completed: isCompleted,
            sessionStartedAt: tenant.created_at,
            stepStartedAt: null,
            profile: {
                business_name: tenant.name,
                company_slug: tenant.slug,
                industry_type: s.industry_type || '', 
                warehouse_location: s.warehouse_location || '',
                shops: usage?.shops_count || 0,
                staff: staffList.length,
                vehicles: usage?.vehicles_count || 0,
                daily_capacity: (usage?.shops_count || 0) * 2
            },
            network: s.network || null,
            inventory: s.inventory || null,
            resources: s.resources || null,
            simulation: s.simulation || null,
            lastSyncedAt: new Date().toISOString(),
            hydrationStatus: 'hydrated',
            syncStatus: 'saved'
        };
    }

    async patchOnboardingState(tenantId: string, payload: any, actorUserId: string): Promise<OnboardingStateResponse> {
        if (payload.profile) {
            const existingSettings = await this.settingsRepo.findByTenantId(tenantId);
            const newSettings = {
                ...(existingSettings?.settings || {}),
                industry_type: payload.profile.industry_type,
                warehouse_location: payload.profile.warehouse_location
            };
            await this.settingsRepo.update(tenantId, { settings: newSettings });

            if (payload.profile.business_name) {
                await this.tenantRepo.update(tenantId, { name: payload.profile.business_name });
            }

            if (payload.profile.shops !== undefined || payload.profile.vehicles !== undefined) {
                await this.usageRepo.upsert({
                    tenant_id: tenantId,
                    shops_count: payload.profile.shops,
                    vehicles_count: payload.profile.vehicles
                });
            }
        }

        if (payload.network || payload.inventory || payload.resources || payload.simulation) {
            const existingSettings = await this.settingsRepo.findByTenantId(tenantId);
            const newSettings = {
                ...(existingSettings?.settings || {}),
                network: payload.network !== undefined ? payload.network : existingSettings?.settings?.network,
                inventory: payload.inventory !== undefined ? payload.inventory : existingSettings?.settings?.inventory,
                resources: payload.resources !== undefined ? payload.resources : existingSettings?.settings?.resources,
                simulation: payload.simulation !== undefined ? payload.simulation : existingSettings?.settings?.simulation
            };
            await this.settingsRepo.update(tenantId, { settings: newSettings });

            const networkRows = payload.network?.rows || payload.network?.data
                || (Array.isArray(payload.network) ? payload.network : null);
            if (networkRows && Array.isArray(networkRows)) {
                await this.shopRepo.bulkUpsert(tenantId, networkRows);
                await this.usageRepo.upsert({
                    tenant_id: tenantId,
                    shops_count: networkRows.length
                });
            }

            const inventoryRows = payload.inventory?.rows || payload.inventory?.products
                || (Array.isArray(payload.inventory) ? payload.inventory : null);
            if (inventoryRows && Array.isArray(inventoryRows)) {
                await this.skuRepo.bulkUpsert(tenantId, inventoryRows);
            }

            const resources = payload.resources;
            if (resources) {
                const staffList = resources.staff || (Array.isArray(resources) ? resources : null);
                if (staffList && Array.isArray(staffList)) {
                    await this.staffRepo.bulkUpsert(tenantId, staffList);
                }

                const vehicleList = resources.vehicles;
                if (vehicleList && Array.isArray(vehicleList)) {
                    await this.usageRepo.upsert({
                        tenant_id: tenantId,
                        vehicles_count: vehicleList.length
                    });
                }
            }
        }

        await this.eventJournal.logEvent({
            tenant_id: tenantId,
            user_id: actorUserId,
            event_type: 'OnboardingStatePatched',
            event_category: EventCategory.Tenant,
            entity_type: 'tenant',
            entity_id: tenantId,
            metadata: payload
        });

        return this.getOnboardingState(tenantId);
    }
}
