import { supabase } from '../lib/supabase';
import { UserRepository } from '../repositories/UserRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { EventJournalService } from './EventJournalService';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { EventCategory, EntityType } from '../constants/events';

export interface SignupInput {
    email: string;
    password: string;
    full_name: string;
    company_name: string;
    company_slug: string;
    plan_id?: string;
}

export interface SignupResult {
    tenant_id: string;
    user_id: string;
    membership_id: string;
    message: string;
}

export class SignupService {
    constructor(
        private userRepo: UserRepository,
        private tenantRepo: TenantRepository,
        private membershipRepo: MembershipRepository,
        private eventJournal: EventJournalService
    ) { }

    async signup(input: SignupInput): Promise<SignupResult> {
        // Validation logic
        const existingTenant = await this.tenantRepo.findBySlug(input.company_slug);
        if (existingTenant) throw new Error(`Company slug "${input.company_slug}" is already taken`);

        const existingUser = await this.userRepo.findByEmail(input.email);
        if (existingUser) throw new Error(`User with email "${input.email}" already exists. Please login.`);

        // Plan ID logic: Auto-generate if missing or zero UUID
        let finalPlanId = input.plan_id;
        if (!finalPlanId || finalPlanId === '00000000-0000-0000-0000-000000000000') {
            finalPlanId = uuidv4();
        }

        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
            email: input.email,
            password: input.password,
            email_confirm: true
        });

        if (authError || !authData.user) throw new Error(authError?.message || 'Failed to create auth user');

        const authUserId = authData.user.id;
        const passwordHash = await bcrypt.hash(input.password, 10);

        // Persistent storage
        const user = await this.userRepo.create({
            id: authUserId,
            email: input.email,
            password_hash: passwordHash,
            full_name: input.full_name
        });

        const tenant = await this.tenantRepo.create({
            name: input.company_name,
            slug: input.company_slug,
            status: 'REGISTERED',
            plan_id: finalPlanId
        });

        const membership = await this.membershipRepo.create({
            tenant_id: tenant.id,
            user_id: user.id,
            role: 'OWNER',
            status: 'ACTIVE'
        });

        // Audit Trail via authoritative event_journal
        await this.eventJournal.logEvent({
            tenant_id: tenant.id,
            user_id: user.id,
            event_type: 'TenantRegistered',
            event_category: EventCategory.Tenant,
            entity_type: EntityType.Tenant,
            entity_id: tenant.id,
            metadata: {
                company_name: input.company_name,
                company_slug: input.company_slug,
                owner_email: input.email,
                signup_plan: finalPlanId
            }
        });

        return {
            tenant_id: tenant.id,
            user_id: user.id,
            membership_id: membership!.id,
            message: 'Signup successful. Tenant is in REGISTERED state.'
        };
    }
}
