import { supabase } from '../lib/supabase';
import { UserRepository } from '../repositories/UserRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { TenantSettingsRepository } from '../repositories/TenantSettingsRepository';
import { UsageCounterRepository } from '../repositories/UsageCounterRepository';
import { EventJournalService } from './EventJournalService';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { EventCategory, EntityType } from '../constants/events';

export interface ProvisionInput {
    company_name: string;
    admin_email: string;
    admin_name: string;
    password?: string;
}

export interface ProvisionResult {
    tenant: {
        id: string;
        company_name: string;
    };
    admin_user: {
        id: string;
        email: string;
    };
    membership: {
        role: string;
    };
}

export class TenantProvisioningService {
    constructor(
        private userRepo: UserRepository,
        private tenantRepo: TenantRepository,
        private membershipRepo: MembershipRepository,
        private settingsRepo: TenantSettingsRepository,
        private usageRepo: UsageCounterRepository,
        private eventJournal: EventJournalService
    ) { }

    async provision(input: ProvisionInput): Promise<ProvisionResult> {
        // Validation logic
        const existingUser = await this.userRepo.findByEmail(input.admin_email);
        if (existingUser) throw new Error(`User with email "${input.admin_email}" already exists`);

        const slug = input.company_name.toLowerCase().replace(/\s+/g, '-') + '-' + Math.random().toString(36).substring(7);

        const tenant = await this.tenantRepo.create({
            name: input.company_name,
            slug,
            status: 'ACTIVE',
            plan_id: uuidv4()
        });

        // Supabase Auth
        const password = input.password || 'TemporaryPassword123!';
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
            email: input.admin_email,
            password: password,
            email_confirm: true
        });

        if (authError || !authData.user) throw new Error(authError?.message || 'Failed to create auth user');

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await this.userRepo.create({
            id: authData.user.id,
            email: input.admin_email,
            full_name: input.admin_name,
            password_hash: passwordHash
        });

        // Permissions
        const membership = await this.membershipRepo.create({
            tenant_id: tenant.id,
            user_id: user.id,
            role: 'OWNER',
            status: 'ACTIVE'
        });

        // Base Config
        await this.settingsRepo.create({
            tenant_id: tenant.id,
            settings: {
                default_timezone: 'UTC',
                default_currency: 'USD',
                dispatch_enabled: false
            }
        });

        // Usage initialization
        await this.usageRepo.create({
            tenant_id: tenant.id,
            shops_count: 0,
            vehicles_count: 0,
            dispatch_runs: 0
        });

        // Immutable Audit Trail
        await this.eventJournal.logEvent({
            tenant_id: tenant.id,
            user_id: user.id,
            event_type: 'TenantProvisioned',
            event_category: EventCategory.Tenant,
            entity_type: EntityType.Tenant,
            entity_id: tenant.id,
            metadata: {
                company_name: input.company_name,
                admin_email: input.admin_email
            }
        });

        return {
            tenant: { id: tenant.id, company_name: tenant.name },
            admin_user: { id: user.id, email: user.email },
            membership: { role: 'owner' }
        };
    }
}
